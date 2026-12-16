(() => {
  "use strict";
  const M=window.MeterModel, D=window.MeterDraw, R=window.MeterRouting;
  const $=id=>document.getElementById(id);
  const board=$("board"), reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const query=new URLSearchParams(location.search);
  const layouts=Object.keys(M.circuits), tasks=[];
  for (const name of layouts) for(const id of M.circuits[name].bulbs)
    for(const meter of ["M","V"]) tasks.push({name,id,meter});
  const sessions={}, passed=new Set();
  let active, taskName="single", prewired=query.get("start")==="wired";
  let start="", selected="", result=null, code="", instruction=null, practiceOpen=false;
  let angles={}, gesture=null, hints=0, faultTimer=0, stagedUpdate=0;
  let adjust=false, cable=-1, routes=[], routeKey="";
  const data=()=>active.board;
  const onTask=()=>data().name!=="free";
  const part=id=>data().parts.find(p=>p.id===id);
  const meterName=id=>id==="M"?"電流計":"電圧計";
  const label=id=>({P:"電池",M:"電流計",V:"電圧計",J:"分岐点 1",K:"分岐点 2"})[id]||"豆電球 "+id;
  const matter=id=>id==="M"?"電流":"電圧";
  const key=()=>data().name+active.target+active.goal;
  const live=()=>!!result && !result.fault;
  const showValues=()=>$("showValues").checked && !practiceOpen;
  const slot=name=>name==="free"?name:name+(prewired?"-wired":"-bare");
  function initialBoard(name) {
    const board=M.preset(name);
    board.meterSize=.76;
    if(!prewired) board.wires=[];
    board.bends=board.wires.map(()=>[]);
    return board;
  }
  const snapshot=()=>JSON.stringify({board:data()});
  // Only an explicit correct answer earns a mark. Redrawing a live circuit
  // (for instance when a lead moves) must not replay the animation.
  const mark=$("correctMark");
  let markTimer;
  function clearMark(){
    clearTimeout(markTimer);
    mark.hidden=true;
  }
  function showMark(target){
    clearMark();
    // A modal dialog paints above the page, including its fixed overlays.
    (target.closest("dialog")||document.body).append(mark);
    const r=target.getBoundingClientRect();
    const left=Math.max(r.left,0), top=Math.max(r.top,0);
    const w=Math.min(innerWidth,r.right)-left, h=Math.min(innerHeight,r.bottom)-top;
    // A touch user may have scrolled the entire board away to reach the switch.
    const limit=Math.min(innerWidth*.68,innerHeight*.68,440);
    const fits=Math.min(w,h)>=Math.min(limit*.65,210);
    mark.style.left=(fits?left+w/2:innerWidth/2)+"px";
    mark.style.top=(fits?top+h/2:innerHeight/2)+"px";
    mark.style.width=(fits?Math.min(limit,w*.88,h*.88):limit)+"px";
    mark.hidden=false;
    markTimer=setTimeout(clearMark,800);
  }
  window.addEventListener("pagehide",clearMark);
  function clearSelection(){
    start=""; selected=""; instruction=null; hints=0; cable=-1;
  }
  // A layout edit changes no circuit equations. A wiring edit still cuts the power.
  const electrical=b=>JSON.stringify([b.wires,b.parts.map(p=>[p.id,p.value])]);
  function remember(before=snapshot()) {
    active.past.push(before);
    if(active.past.length>75) active.past.shift();
    active.future=[];
  }
  function disconnect() {
    clearMark();
    clearTimeout(faultTimer);
    if($("alert").open) $("alert").close();
    $("burst").hidden=true;
    result=null; code=""; adjust=false; clearSelection();
  }
  function restore(from,to) {
    if(!active[from].length) return;
    const next=JSON.parse(active[from].pop());
    if(!result?.fault && electrical(next.board)===electrical(data()))clearSelection();
    else disconnect();
    active[to].push(snapshot());
    Object.assign(active,next);
    render();
  }
  function choose(name,target,goal) {
    disconnect();
    if(name!=="free") taskName=name;
    if(!sessions[slot(name)]) sessions[slot(name)]={
      board:initialBoard(name), target:M.circuits[name].bulbs[0]||"", goal:"M",
      past:[], future:[]
    };
    active=sessions[slot(name)];
    if(target && M.circuits[name].bulbs.includes(target)) active.target=target;
    if(goal) active.goal=goal;
    angles={}; render();
  }
  function reset(keepValues=false) {
    remember(); disconnect();
    const b=initialBoard(data().name);
    b.meterSize=data().meterSize;
    if(keepValues) for(const p of b.parts) if(part(p.id)) p.value=part(p.id).value;
    active.board=b;
    render();
  }
  function next() {
    const index=tasks.findIndex(t=>t.name===data().name && t.id===active.target && t.meter===active.goal);
    const order=tasks.slice(index+1).concat(tasks.slice(0,index+1));
    const t=order.find(t=>!passed.has(t.name+t.id+t.meter))||order[0];
    choose(t.name,t.id,t.meter);
    reset(true);
  }
  function options(id,value) {
    const select=document.createElement("select");
    for(const v of M.values[M.types[id]]) select.add(new Option(D.fmt(id,v),v,false,v===value));
    return select;
  }
  function updateValue(id,value) {
    const kind=M.types[id];
    if(!M.values[kind]?.includes(value)) return;
    remember(); disconnect();
    if(part(id)) part(id).value=value;
    render();
    $("value"+id)?.focus({preventScroll:true});
  }
  function nextId(kind) {
    return Object.keys(M.types).find(k=>M.types[k]===kind&&!part(k));
  }
  function panel() {
    const task=onTask(), name=data().name;
    const pressed=(el,b)=>el.setAttribute("aria-pressed",String(b));
    const text=task?"豆電球 "+active.target+(active.goal==="M"?" を流れる電流":" の両端の電圧")+"を測ろう":"自由に回路を組んでみよう";
    $("question").textContent=text;
    $("lesson").hidden=!task; $("build").hidden=task;
    $("progress").textContent=passed.size+" / "+tasks.length+" 課題クリア";
    pressed($("task"),task && !prewired);
    pressed($("wired"),task && prewired);
    for(const k of layouts) pressed($(k),k===name);
    pressed($("current"),active.goal==="M");
    pressed($("voltage"),active.goal==="V");
    for(const button of document.querySelectorAll("[data-meter-size]"))
      pressed(button,Number(button.dataset.meterSize)===data().meterSize);
    $("arrange").disabled=!data().parts.length || !!result?.fault;
    $("wireMode").disabled=!data().wires.length || !!result?.fault;
    pressed($("wireMode"),adjust);
    $("wireMode").querySelector("span").textContent=adjust?"調整を終了":"導線を調整";
    const wireHelp=$("wireHelp");
    wireHelp.querySelector("b").textContent=data().wires.length?"導線はドラッグで移動、":"導線は押すと";
    wireHelp.lastChild.textContent=data().wires.length?"押すと外れます。":"外れます。";
    const target=$("target");
    if(target.dataset.name!==name) {
      target.dataset.name=name;
      target.replaceChildren();
      for(const id of M.circuits[name].bulbs) {
        const el=document.createElement("button");
        el.textContent=id; el.id="target"+id;
        el.addEventListener("click",()=>choose(name,id));
        target.append(el);
      }
    }
    for(const id of M.circuits[name].bulbs) pressed($("target"+id),id===active.target);
    for(const btn of document.querySelectorAll("#build [data-pick]")) btn.disabled=!nextId(btn.dataset.pick);
    for(const id of ["M","V"]) {
      const placed=!!part(id), el=$("add"+id);
      el.closest(".kit").classList.toggle("placed",placed);
      $("mark"+id).textContent=placed?"✓":"＋";
      el.setAttribute("aria-label",meterName(id)+(placed?"を選ぶ":"を置く"));
      el.title=placed?"押して計器を選択・取り外し":"押すか、配線台までドラッグ";
      const socket=M.socket(data(),id);
      for(const btn of $("range"+id).children) {
        btn.disabled=!placed;
        const pin=btn.dataset.jack;
        pressed(btn,start===pin);
        btn.dataset.used=String(placed && data().wires.some(w=>w.includes(pin)));
        btn.title=D.name(pin)+(placed ? socket && M.negative(pin) && pin!==socket ? " に差し替える":" を選ぶ":"（先に計器を置く）");
      }
      const m=result?.meters[id], max=M.range(data(),id);
      const output=$("read"+id);
      output.classList.toggle("concealed",!showValues());
      output.textContent=!showValues() ? "測定値は非表示" : m?.reading!=null && m.connected ?
        D.amount(id,m.reading,max) : "— "+D.unit(id,max);
    }
    const values=$("values");
    values.replaceChildren();
    for(const p of data().parts.filter(p=>p.kind==="lamp"||p.kind==="battery")) {
      const el=document.createElement("label"),sel=options(p.id,p.value);
      el.append(label(p.id),sel); sel.id="value"+p.id;
      sel.setAttribute("aria-label",label(p.id)+(p.id==="P"?"の電圧":"の抵抗"));
      sel.onchange=()=>updateValue(p.id,Number(sel.value));
      values.append(el);
    }
    $("undo").disabled=!active.past.length;
    $("redo").disabled=!active.future.length;
    $("reset").setAttribute("aria-label",task?"最初の配線に戻す":"すべての部品を外す");
    $("reset").title=$("reset").getAttribute("aria-label");
    $("lab").dataset.on=live();
    $("lab").dataset.trip=!!result?.fault;
    $("stateText").textContent=result?.fault?"自動遮断":live()?"通電中":"配線中";
    $("power").setAttribute("aria-checked",String(live()));
    $("power").querySelector("span").textContent=live()?"スイッチを切る":"スイッチを入れる";
    $("remove").hidden=!selected || (onTask() && !D.meter(part(selected)));
    if(selected) $("remove").textContent=label(selected)+"を外す";
    $("empty").hidden=!!data().parts.length;
    if($("leads").open) list();
  }

  function redraw() {
    const key=JSON.stringify([data().parts,data().wires,data().bends]);
    if(routeKey!==key){routes=R.routeBoard(data(),D);routeKey=key;}
    const view={result,selected,start,target:active.target,motion:$("motion").checked,showValues:showValues(),
      routes,cable,adjust};
    board.innerHTML=D.scene(data(),view,angles);
    trace();
    const last=angles;
    angles={};
    for (const p of data().parts.filter(D.meter)) {
      const dial=board.querySelector('[data-part="'+p.id+'"] .needle');
      const ratio=(result?.meters[p.id]?.reading||0)/M.range(data(),p.id);
      angles[p.id]=ratio;
      if(!reduced.matches && Math.abs(ratio-(last[p.id]||0))>1e-7 && dial.animate) {
        dial.animate([{transform:"rotate("+dial.dataset.start+"deg)"},{transform:dial.style.transform}],
          {duration:result?.fault?270:560,easing:"cubic-bezier(.24,.83,.25,1.09)"});
      }
    }
  }
  function render() {
    redraw(); panel(); guide();
  }
  function describe(t,more="",tone="") {
    $("feedback").textContent=t; $("detail").textContent=more;
    $("guide").dataset.tone=tone;
    $("badge").textContent=tone==="good"?"✓":tone==="bad"?"!":"i";
  }
  function missing(id) {
    return [id+"L",M.socket(data(),id)].filter(pin=>!pin||!data().wires.some(w=>w.includes(pin)));
  }
  function guide() {
    $("cancel").hidden=!start;
    $("next").hidden=code!=="ok";
    $("hint").hidden=!onTask() || !!start || code==="ok";
    $("hint").textContent=hints?"もう一歩":"ヒント";
    if(start) return describe(D.name(start)+" を選択中","つなぐ先の丸い端子を押してください。");
    if(instruction) return describe(...instruction);
    if(code) return feedback();
    if(!onTask()) return describe("電池と豆電球を置いて、端子どうしをつなごう。","導線を押すと外れます。部品を選ぶと取り外せます。");
    if(!part("V")&&!part("M")) return describe("まず、使う計器を選ぼう。",
      prewired?"電池と豆電球はつながっています。必要に応じて導線を外しましょう。":
      "電池と豆電球はドラッグで動かせます。端子を2つ押すと導線がつながります。");
    if(!part(active.goal) || missing(active.goal).length)
      return describe("つなぎたい端子を順に2つ押そう。","導線を外すときは線を押します。端子からのドラッグでもつなげます。");
    describe("スイッチを入れて、針の振れ方を見よう。","＋・−の向きと、計器の最大目盛を確かめましょう。");
  }
  function feedback() {
    const id=active.target, goal=active.goal, lamp=label(id), meter=meterName(goal);
    const bad=(t,d)=>describe(t,d,"bad"),good=(t,d)=>describe(t,d,"good");
    if(result.fault) return bad($("alertTitle").textContent,$("advice").textContent);
    const supply=D.amount("M",result.supply,.5);
    switch(code) {
      case "ok": {
        if(!showValues()) return good("正解！ "+lamp+" の"+matter(goal)+"を測れる配線です。",
          "「目盛りを拡大」で、つないだ−端子に合う段を選んで針を読もう。");
        const read=D.amount(goal,result.meters[goal].reading,M.range(data(),goal));
        const extra=goal==="V" && data().name==="parallel" ?
          "並列のAとBは両端が同じ2点につながるので、電圧も同じです。" :
          goal==="M" && ["parallel","mixed"].includes(data().name) ?
          "枝の電流を測れました。分岐する前の電流は "+supply+" です。" :
          goal==="M"?"電流計を直列につなぐと、豆電球と同じ電流が流れます。":
          "電圧計を並列につなぐと、豆電球の両端の電位差が分かります。";
        return good("正解！ "+lamp+" の"+matter(goal)+"は "+read,extra);
      }
      case "noBattery":return bad("電池がありません。","部品箱から電池を置きましょう。");
      case "pick":return bad("まだ"+lamp+"の"+matter(goal)+"を測れていません。","どの計器を使えばよいか、部品箱から選びましょう。");
      case "connect":return bad(meter+"の導線が足りません。",meter+"の＋端子と−端子をどちらもつなぎましょう。");
      case "floating":return bad(meter+"が電池につながっていません。","端子から電池までの道筋をたどりましょう。");
      case "partial":return bad("回路につながっていない計器があります。","＋と−の両方に導線をつなぐか、使わない計器を取り外しましょう。");
      case "bridgeA":return bad("電流計の両端が導線でつながっています。","電流計を通らずに進める導線を外しましょう。");
      case "bridgeV":return bad("電圧計の両端が同じ電位です。","豆電球の両側を探しましょう。");
      case "seriesV":return bad("電圧計が電流の通り道に入っています。","もとの導線を戻し、電圧計は豆電球の両端につなぎましょう。");
      case "open":return bad("回路が途切れています。","電池の＋から豆電球を通って−に戻る道を確かめましょう。");
      case "changed":return bad("豆電球のつなぎ方を確認しよう。",
        prewired?"回路を最初の形に戻して、計器のつなぎ方だけを変えましょう。":
        "選んだ回路の図と、豆電球のつながり方を見比べましょう。");
      case "noAmps":return bad("電流計に電流が流れていません。","電流を測りたい道に電流計が入っているか確かめましょう。");
      case "trunk":return bad("今測っているのは、回路全体の電流です。",lamp+"のある枝に電流計を移しましょう。");
      case "branch":return bad("別の枝の電流を測っています。",lamp+"を通る電流の道をたどりましょう。");
      case "ends":return bad("電圧計が測っている2点を確認しよう。",lamp+"の左右の端子と同じ2点につなぎましょう。");
      case "sourceV":return good("電池の両端の電圧を測れました。","理想的な電圧計には電流が流れません。");
      case "inactive":return describe("電流が流れていない部品があります。","使わない部品は外せます。"+(showValues()?"全体の電流は "+supply+" です。":""));
      case "live":return good("回路に電流が流れています。",(showValues()?"電池から出る電流は "+supply+"。":"")+"計器の位置や豆電球の抵抗を変えてみましょう。");
    }
  }

  function hint() {
    const id=active.target, a=active.goal==="M";
    hints++;
    if(hints===1) return describe(a?"電流計は、測りたい豆電球と直列に。":"電圧計は、測りたい豆電球と並列に。",
      a?"その豆電球を通る電流が、必ず計器も通るようにします。":"豆電球の両端と電圧計の両端をそれぞれつなぎます。");
    if(!part(active.goal)) return describe(meterName(active.goal)+"を配線台に置こう。","計器を押すと、空いている場所に置けます。");
    if(!prewired) {
      // Show one possible solution only as a hint. Assessment uses the electrical paths.
      const leads=M.preset(data().name).wires;
      const jack=M.socket(data(),active.goal)||active.goal+"1";
      if(a) {
        const i=leads.findIndex(w=>w.includes(id+"L"));
        leads.splice(i,1,[leads[i][0],"ML"],[jack,id+"L"]);
      } else leads.push([id+"L","VL"],[id+"R",jack]);
      const left=leads.filter(([x,y])=>!data().wires.some(w=>w.includes(x)&&w.includes(y)));
      if(left.length) {
        const pair=left[(hints-2)%left.length];
        board.querySelectorAll(".hint").forEach(el=>el.classList.remove("hint"));
        for(const pin of pair) board.querySelector('[data-pin="'+pin+'"]')?.classList.add("hint");
        return describe("つなぎ方の例　"+pair.map(D.name).join(" と "),"金色で囲んだ2つの端子をつなぎます。");
      }
    }
    const index=data().wires.findIndex(w=>w.includes(id+"L")&&!w.some(p=>p[0]==="M"||p[0]==="V"));
    if(a && index>=0) {
      board.querySelector('[data-wire="'+index+'"]').classList.add("hint");
      return describe("例えば、金色で囲んだ導線を外してみよう。","空いた2点の間に電流計を入れ、電池の＋側を計器の＋につなぎます。");
    }
    for(const pin of [id+"L",id+"R",active.goal+"L",M.socket(data(),active.goal)||active.goal+"1"]) {
      board.querySelector('[data-pin="'+pin+'"]')?.classList.add("hint");
    }
    describe(a?"外した導線の両端を、電流計の＋と−につなごう。":"豆電球 "+id+" の両端に電圧計をつなごう。",
      "電池の＋側に計器の＋がくる向きにします。最大目盛が小さすぎないかも確認しましょう。");
  }
  function trip(f) {
    const m=meterName(f.id);
    let title="",why="",advice="";
    if(f.type==="short"){
      title="ショート！";
      why=f.id==="M"?"豆電球を通らず、電流計だけを通って電池の＋と−がつながっています。":
        "電池の＋と−が導線だけでつながっています。";
      advice=f.id==="M"?"電流計は豆電球と直列に。先に導線を1本外して、そこに入れましょう。":
        "オレンジ色の経路をたどり、電池の両端を直結している導線を外しましょう。";
    } else if(f.type==="bypass"){
      title="豆電球 "+f.id+" がショート！";
      why="この豆電球の両端が、抵抗ゼロの道でつながっています。";
      advice="オレンジ色の道を外しましょう。電圧を測るときは電圧計を使います。";
    } else if(f.type==="jack"){
      title="−端子が重複しています"; why=m+"の−端子は1つだけ使います。"; advice="余分な導線を外しましょう。";
    } else if(f.type==="over"){
      title="針が振り切れた！";
      why=m+"の最大目盛 "+D.fmt(f.id,f.max)+(showValues()?
        " に対し、"+D.amount(f.id,Math.abs(f.value),f.max)+" です。":" を超えています。");
      advice=(f.value<0?"＋と−も逆です。端子を入れ替え、":"")+"より大きな値の−端子に差し替えましょう。";
    } else {
      title="針が逆向きです";
      why=m+"の＋と−が逆につながっています。";
      advice="電池の＋側が計器の＋になるように、2本の導線を入れ替えましょう。";
    }
    $("alertTitle").textContent=title;
    $("reason").textContent=why; $("advice").textContent=advice;
    $("warningIcon").innerHTML=f.type==="over"||f.type==="reverse"?
      `<svg viewBox="0 0 100 70"><path d="M10 55a40 40 0 0 1 80 0" fill="none" stroke="#ffcc69" stroke-width="7" stroke-dasharray="4 4"/><g transform="rotate(${f.type==="over"?78:-78} 50 55)"><path d="M50 55V4" stroke="#ff6845" stroke-width="6"/></g><circle cx="50" cy="55" r="7" fill="white"/></svg>`:
      '<svg viewBox="0 0 100 70"><path d="M55 1 23 41H45L39 69 78 26H54L65 1Z" fill="#ffce5c" stroke="#fff1b8" stroke-width="2"/></svg>';
    $("burst").hidden=false;
    faultTimer=setTimeout(()=>{
      if(result?.fault===f) $("alert").showModal();
    },reduced.matches?0:390);
  }
  function power() {
    if(live()) { disconnect(); render(); return; }
    if(result?.fault) return;
    disconnect();
    if(!part("P")){
      instruction=["電池がありません。","部品箱から電池を置きましょう。","bad"];
      render(); return;
    }
    result=M.solve(data());
    code=M.assess(data(),result,active.target,active.goal);
    if(code==="ok") passed.add(key());
    if(result.fault) trip(result.fault);
    render();
    if(code==="ok") showMark($("viewport"));
  }
  function clearAlert() {
    if(!result?.fault) return;
    const fault=result.fault;
    const copy=[$("alertTitle").textContent,$("advice").textContent,"bad"];
    disconnect(); instruction=copy; render();
    for(const index of fault.route||[]) board.querySelector('[data-wire="'+index+'"]')?.classList.add("hot");
  }
  function replug(oldPin,id) {
    remember(); disconnect();
    data().wires=data().wires.map(pair=>pair.map(p=>p===oldPin?id:p));
    instruction=[D.name(id)+" に差し替えました。","スイッチを入れて、針がどこまで振れるか確かめましょう。"];
    render();
  }
  function pin(id) {
    const socket=M.negative(id) && M.socket(data(),id[0]);
    if(socket && id!==socket && (!start || start===socket)) return replug(socket,id);
    if(!start || start===id) {
      const clear=start===id;
      disconnect(); start=clear?"":id;
      render(); return;
    }
    if(!M.canWire(data(),start,id)){
      const conflict=socket && socket!==id || (M.negative(start)&&M.negative(id)&&start[0]===id[0]);
      const msg=conflict?"使う−端子は計器1台につき1つです。":"その2点は接続済みです。";
      describe(msg,conflict?"いったん取り消して、使いたい−端子を押すと差し替えられます。":"他の端子を選ぶか、取り消してください。","bad");
      if($("leads").open) $("listTitle").textContent=msg;
      return;
    }
    remember();
    data().wires.push([start,id]);
    data().bends.push([]);
    disconnect(); render();
  }
  function cut(index) {
    if(!data().wires[index])return;
    remember(); disconnect();
    data().wires.splice(index,1);
    data().bends.splice(index,1);
    instruction=["導線を1本外しました。","空いた端子と計器の端子を選ぶと、導線でつながります。"];
    render();
  }
  function remove(id) {
    if(!part(id) || (onTask()&&!D.meter(part(id)))) return;
    remember(); disconnect();
    data().parts=data().parts.filter(p=>p.id!==id);
    data().bends=data().bends.filter((_,i)=>data().wires[i].every(pin=>pin[0]!==id));
    data().wires=data().wires.filter(w=>w.every(pin=>pin[0]!==id));
    render();
  }
  function list() {
    const ports=$("portList"), leads=$("wireList");
    ports.replaceChildren(); leads.replaceChildren();
    for(const token of M.contacts(data().parts)) {
      const button=document.createElement("button");
      button.textContent=D.name(token);
      button.setAttribute("aria-pressed",String(token===start));
      button.onclick=()=>pin(token);
      ports.append(button);
    }
    $("listTitle").textContent=!data().parts.length?"先に部品を置きましょう。":start?
      D.name(start)+" からつなぐ先を選んでください。":"上の端子を2つ選ぶとつながります。";
    data().wires.forEach(([a,b],i)=>{
      const button=document.createElement("button"), strong=document.createElement("strong");
      const [first,last]=D.wireColors(a,b);
      button.style.setProperty("--lead",last?"linear-gradient(90deg,"+first+" 50%,"+last+" 50%)":first);
      strong.textContent="外す"; button.append(D.name(a)+" ↔ "+D.name(b),strong);
      const row=document.createElement("div"), follow=document.createElement("input");
      row.className="wireRow";
      follow.type="button";follow.value="たどる";
      follow.setAttribute("aria-label",D.name(a)+" と "+D.name(b)+" の導線をたどる");
      follow.onclick=()=>{
        $("leads").close();
        adjust=true;selectCable(i);
        board.querySelector('[data-wire="'+i+'"]').focus({preventScroll:true});
      };
      button.onclick=()=>cut(i); row.append(button,follow);leads.append(row);
    });
  }

  // Keep the complete part and its terminals inside the board.
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function point(e) {
    const pt=board.createSVGPoint();
    pt.x=e.clientX; pt.y=e.clientY;
    const {x,y}=pt.matrixTransform(board.getScreenCTM().inverse());
    return [x,y];
  }
  function position(p,x,y) {
    const [w,h]=D.bounds(p);
    const top=p.kind==="junction"?h+25:h+10;
    return [clamp(Math.round(x),w+12,888-w),clamp(Math.round(y),top,494-h)];
  }
  function clearance(p,other) {
    const [w,h]=D.bounds(p), [u,v]=D.bounds(other);
    // Leads leave lamps sideways and meters below. The mixed circuit has
    // 14 bench units between a full-size meter and the adjacent lamp.
    return [w+u+14,h+v+(D.meter(p)||D.meter(other)?18:10)];
  }
  function fits(p,x,y,parts=data().parts) {
    return !parts.some(other=>{
      if(other.id===p.id) return false;
      const [dx,dy]=clearance(p,other);
      const horizontal=Math.abs(x-other.x);
      const lower=y>=other.y?p:other;
      // Include the small grip above a junction when it sits under a body.
      const grip=lower.kind==="junction" && horizontal<dx-8?17:0;
      return horizontal<dx && Math.abs(y-other.y)<dy+grip;
    });
  }
  // The nearest valid point is at the requested position, opposite a part's
  // edge, or at the intersection of two such edges. No coarse placement grid.
  function vacant(p,requested,parts=data().parts) {
    const [sx,sy]=position(p,...requested);
    if(fits(p,sx,sy,parts)) return [sx,sy];
    const xs=[sx,0,900], ys=[sy,0,504];
    for(const other of parts) {
      if(other.id===p.id)continue;
      const [dx,dy]=clearance(p,other);
      xs.push(other.x-dx,other.x+dx);
      ys.push(other.y-dy,other.y+dy);
      if(other.kind==="junction")ys.push(other.y-dy-17);
      if(p.kind==="junction")ys.push(other.y+dy+17);
    }
    let best=null, cost=Infinity;
    for(const a of xs) for(const b of ys) {
      const [x,y]=position(p,a,b), delta=(x-sx)**2+(y-sy)**2;
      if(delta<cost && fits(p,x,y,parts)){cost=delta;best=[x,y];}
    }
    return best;
  }
  function home(id,tidy=false) {
    if(data().name==="single" && ["M","V"].includes(id))return [id==="M"?190:710,217];
    if(tidy && data().name==="free")return {
      P:[450,423], A:[340,89], B:[560,89], C:[340,259], D:[560,259],
      J:[211,303], K:[689,303], M:[119,117], V:[781,117]
    }[id];
    return {P:[450,418], A:[307,99], B:[593,99], C:[450,261], D:[700,263],
      J:[252,267], K:[648,267], M:[119,119], V:[781,119]}[id];
  }
  function changeLayout(size,tidy=false) {
    if(gesture || result?.fault || ![.64,.76,1].includes(size))return;
    const b=data(), original=tidy?M.preset(b.name).parts:[];
    // Work on a copy. If the larger instruments cannot fit, leave all parts in place.
    const parts=b.parts.map(p=>{
      const base=original.find(other=>other.id===p.id);
      const [x,y]=base?[base.x,base.y]:tidy?home(p.id,true):[p.x,p.y];
      return {...p,x,y};
    });
    const fixed=parts.filter(p=>!D.meter(p));
    for(const p of parts.filter(D.meter)) {
      p.size=size;
      const pos=vacant(p,[p.x,p.y],fixed);
      if(!pos)return describe("大きな計器を置く場所がありません。","「配置を整える」を押すか、計器を小さくしてください。","bad");
      [p.x,p.y]=pos;
      fixed.push(p);
    }
    const resetBends=tidy && b.bends.some(group=>group.length);
    if(!resetBends && b.meterSize===size && JSON.stringify(b.parts)===JSON.stringify(parts))return;
    remember();clearSelection();
    if(resetBends)b.bends=b.wires.map(()=>[]);
    b.parts=parts;b.meterSize=size;render();
  }
  for(const button of document.querySelectorAll("[data-meter-size]"))
    button.onclick=()=>changeLayout(Number(button.dataset.meterSize));
  $("arrange").onclick=()=>changeLayout(data().meterSize,true);

  function place(kind,where) {
    const id=nextId(kind);
    if(!id)return;
    const p=M.part(id,0,0);
    if(D.meter(p))p.size=data().meterSize;
    const pos=vacant(p,where||home(id));
    if(!pos) return describe("部品を置ける場所がありません。","他の部品を少し動かしてください。","bad");
    remember(); disconnect();
    [p.x,p.y]=pos;
    data().parts.push(p);
    instruction=[label(p.id)+"を置きました。",D.meter(p)?"赤い＋端子と、黒い−端子3つのうち1つを使います。導線は押すと外れます。":"本体をドラッグして移動できます。丸い端子を順に押してつなぎましょう。"];
    render();
  }

  function selectPart(id) {
    const previous=selected;
    interrupt();
    clearSelection();
    selected=previous===id?"":id;
    if(selected && !live()) instruction=[label(id)+"を選択中",onTask()&&!D.meter(part(id))?
      "本体をドラッグして動かします。導線はそのままついてきます。":
      "本体を動かすか、「"+label(id)+"を外す」を押します。"];
    render();
  }
  // Only the layout owns the bends. Editing a live wire leaves its pin pair,
  // current, colour, needle angle and answer untouched.
  function trace(index=cable) {
    const lead=!result?.fault && data().wires[index];
    const mark=$("traceWire");
    board.classList.toggle("tracing",!!lead);
    board.classList.toggle("dragWire",!!gesture?.dragged && gesture.wire!==undefined);
    for(const el of board.querySelectorAll(".trace"))el.classList.remove("trace");
    if(lead){
      board.querySelector('[data-wire="'+index+'"]').classList.add("trace");
      mark.setAttribute("href","#cable-"+index);
      for(const pin of lead)board.querySelector('[data-pin="'+pin+'"]').classList.add("trace");
      $("fromPin").textContent=D.name(lead[0]);
      $("toPin").textContent=D.name(lead[1]);
    } else mark.removeAttribute("href");
    $("tracePanel").hidden=!lead && !adjust;
    $("traceHelp").hidden=!!lead;
    $("traceLabel").hidden=!lead;
    $("cableTip").style.visibility=lead||adjust?"hidden":"";
    const all=!lead && adjust && data().bends.some(set=>set.length);
    $("autoWire").hidden=!all && !(lead && index===cable && data().bends[index].length);
    $("bendHelp").hidden=all || $("autoWire").hidden;
    $("autoWire").textContent=all?"すべて自動":"自動に戻す";
  }
  function selectCable(i){
    if(!data().wires[i] || result?.fault)return;
    clearSelection();cable=i;render();
  }
  $("wireMode").onclick=()=>{
    if(gesture || result?.fault)return;
    adjust=!adjust;clearSelection();render();
  };
  $("autoWire").onclick=()=>{
    if(gesture || result?.fault)return;
    if(cable>=0 && data().bends[cable]?.length){
      remember(); data().bends[cable]=[];
    }else if(cable<0 && adjust && data().bends.some(set=>set.length)){
      remember(); data().bends=data().wires.map(()=>[]);
    }
    render();
  };
  function removeBend(slot){
    if(!data().bends[cable]?.[slot])return;
    remember();data().bends[cable].splice(slot,1);render();
  }
  function bendAt(i,slot,x,y){
    const r=routes[i];
    if(slot===undefined){
      const j=r.knots.findIndex(([u,v])=>Math.hypot(u-x,v-y)<17);
      if(j<0)return {...R.grab(r,x,y),insert:true};
      slot=j;
    }
    return {slot,point:r.knots[slot],axis:data().bends[i][slot][2],insert:false};
  }
  function moveBend(i,bend,x,y){
    if(!Number.isFinite(x)||!Number.isFinite(y)||!data().bends[i])return;
    const {keepOut}=R.equipment(data(),D,false);
    const [u,v]=R.project([x,y],keepOut);
    data().bends[i].splice(bend.slot,bend.insert?0:1,[u,v,bend.axis]);
    bend.insert=false;
  }
  board.addEventListener("pointerover",e=>{
    if(gesture||e.pointerType!=="mouse"||cable>=0||start)return;
    const el=e.target.closest("[data-wire]");
    if(el && !el.classList.contains("trace"))trace(Number(el.dataset.wire));
  });
  board.addEventListener("pointerout",e=>{
    if(gesture||cable>=0||e.pointerType!=="mouse")return;
    const el=e.target.closest("[data-wire]");
    if(el && !el.contains(e.relatedTarget))trace();
  });
  board.addEventListener("focusin",e=>{
    if(!gesture && e.target.hasAttribute("data-wire"))trace(Number(e.target.dataset.wire));
  });
  board.addEventListener("focusout",e=>{
    if(!gesture && e.target.hasAttribute("data-wire"))trace();
  });
  function clickItem(el) {
    if(el.dataset.pin) pin(el.dataset.pin);
    else if(el.dataset.bend!==undefined)removeBend(Number(el.dataset.bend));
    else if(el.dataset.wire!==undefined) {
      const i=Number(el.dataset.wire);
      if(adjust)selectCable(i);else cut(i);
    }
    else if(el.classList.contains("movable")) {
      const id=el.dataset.part;
      if((id==="M"||id==="V") && !start && !result?.fault) reader.open(id,false);
      else selectPart(id);
    }
  }
  const pickSelector="[data-pin],[data-wire],[data-bend],.movable";
  function gestureStart(e,item) {
    if(gesture||e.button!==0||!e.isPrimary||result?.fault) return;
    const {pin,part:id,pick,bend}=item.dataset;
    const wire=bend!==undefined?cable:item.dataset.wire!==undefined?Number(item.dataset.wire):undefined;
    const selectedPart=id?part(id):null, [x,y]=point(e);
    const host=pick?item:board;
    host.setPointerCapture(e.pointerId);
    gesture={item,pin,id,pick,wire,host,token:e.pointerId,x:e.clientX,y:e.clientY,dragged:false,previousCable:cable,
      before:snapshot(), offset:selectedPart?[selectedPart.x-x,selectedPart.y-y]:null};
    if(wire!==undefined)gesture.bend=bendAt(wire,bend===undefined?undefined:Number(bend),x,y);
  }
  function interrupt() {
    if(!gesture)return;
    const g=gesture;
    gesture=null;
    if(g.host.hasPointerCapture(g.token)) g.host.releasePointerCapture(g.token);
    cancelAnimationFrame(stagedUpdate);
    $("dragLabel")?.remove();
    if(g.dragged && (g.id||g.wire!==undefined)) {
      Object.assign(active,JSON.parse(g.before));cable=g.previousCable;
    }
    render();
  }
  function nearPin(e) {
    const [x,y]=point(e);
    let best=31, found="";
    for(const token of M.contacts(data().parts)) {
      const [a,b]=D.pinAt(part(token[0]),token[1]);
      const dist=Math.hypot(x-a,y-b);
      if(dist<best){best=dist; found=token;}
    }
    return found;
  }
  // An SVG group with touch-action:none can still lose its pointer to page
  // panning. Reserve only one-finger gestures starting on an interactive item.
  board.addEventListener("touchstart",e=>{
    if(e.cancelable && e.touches.length===1 && e.target.closest(pickSelector))
      e.preventDefault();
  },{passive:false});
  board.addEventListener("pointerdown",e=>{
    if(!e.isPrimary || gesture)return;
    const item=e.target.closest(pickSelector);
    if(!item) {
      if(start||selected||cable>=0){clearSelection();render();}
      return;
    }
    gestureStart(e,item);
  });
  function movePart(g,x,y) {
    const p=part(g.id);
    if(!p) return;
    const [a,b]=position(p,x+g.offset[0],y+g.offset[1]);
    if(fits(p,a,b)){p.x=a;p.y=b;return;}
    // A sub-pixel pointer difference near a component must not strand
    // the dragged part on the opposite side of the bench.
    const near=vacant(p,[a,b]);
    if(near && Math.hypot(near[0]-a,near[1]-b)<=14){
      [p.x,p.y]=near;return;
    }
    // Slide along the edge instead of sticking when one coordinate is blocked.
    if(fits(p,a,p.y))p.x=a;
    else if(fits(p,p.x,b))p.y=b;
  }
  document.addEventListener("pointermove",e=>{
    const g=gesture;
    if(!g||g.token!==e.pointerId) return;
    if(!g.dragged) {
      if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<6) return;
      g.dragged=true;
      if(g.wire!==undefined){
        clearSelection();cable=g.wire;
      } else if(g.pin || g.id) {
        if(g.pin) { disconnect(); start=g.pin; }
        else clearSelection();
        render();
      }
    }
    const [x,y]=point(e);
    if(g.pin){
      const [sx,sy]=D.pinAt(part(g.pin[0]),g.pin[1]);
      const end=nearPin(e);
      $("ghost").setAttribute("d","M"+sx+" "+sy+"L"+x+" "+y);
      $("ghost").setAttribute("stroke",D.leads[g.pin]||D.leads[end]||"#ffda7e");
      for(const q of board.querySelectorAll("[data-pin]")) q.classList.toggle("candidate",q.dataset.pin===end);
    } else if(g.id || g.wire!==undefined) {
      if(g.id)movePart(g,x,y);
      else moveBend(g.wire,g.bend,x,y);
      cancelAnimationFrame(stagedUpdate);
      stagedUpdate=requestAnimationFrame(redraw);
    } else if(g.pick) {
      const drag=$("dragLabel")||document.createElement("span");
      drag.id="dragLabel";
      drag.textContent=label(nextId(g.pick)||({amp:"M",volt:"V"})[g.pick]);
      drag.style.left=e.clientX+"px"; drag.style.top=e.clientY+"px";
      if(!drag.isConnected) document.body.append(drag);
    }
  });
  document.addEventListener("pointercancel",e=>{ if(gesture?.token===e.pointerId) interrupt(); });
  window.addEventListener("blur",interrupt);
  let suppressClick="";
  document.addEventListener("pointerup",e=>{
    const g=gesture;
    if(!g||g.token!==e.pointerId) return;
    gesture=null;
    cancelAnimationFrame(stagedUpdate);
    $("dragLabel")?.remove();
    if(!g.dragged) {
      if(!g.pick) clickItem(g.item);
      return;
    }
    const [x,y]=point(e);
    if(g.pin){
      const end=nearPin(e);
      redraw();
      if(end&&end!==g.pin) pin(end);
      else { start=""; instruction=["導線はまだつながっていません。","丸い端子の上で指を離してください。"]; render(); }
    } else if(g.id || g.wire!==undefined){
      if(g.id)movePart(g,x,y);
      else moveBend(g.wire,g.bend,x,y);
      if(g.before!==snapshot()) remember(g.before);
      render();
    } else if(g.pick) {
      suppressClick=g.pick;
      setTimeout(()=>{suppressClick="";},350);
      const rect=$("viewport").getBoundingClientRect();
      if(x<0||x>900||y<0||y>504||e.clientX<rect.left||e.clientX>rect.right||
        e.clientY<rect.top||e.clientY>rect.bottom) return;
      const existing={amp:"M",volt:"V"}[g.pick];
      if(!part(existing)) place(g.pick,[x,y]);
      else {
        const p=part(existing), pos=vacant(p,[x,y]);
        if(!pos)return;
        remember(); clearSelection(); [p.x,p.y]=pos; render();
      }
    }
  });
  board.addEventListener("click",e=>{
    const item=e.target.closest(pickSelector);
    if(e.detail===0 && item) clickItem(item);
  });
  board.addEventListener("keydown",e=>{
    const item=e.target.closest(pickSelector);
    if(!item) return;
    const {pin,part:id,wire,bend}=item.dataset;
    const i=bend!==undefined?cable:Number(wire);
    let focus;
    if(["Enter"," "].includes(e.key)) {
      e.preventDefault(); clickItem(item);
      if(adjust && wire!==undefined)focus='[data-wire="'+i+'"]';
    } else if((wire!==undefined||bend!==undefined) && e.key.startsWith("Arrow")){
      e.preventDefault();
      const [dx,dy]=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key];
      const step=e.shiftKey?30:10;
      const path=board.querySelector('[data-wire="'+i+'"] .under');
      const p=path.getPointAtLength(path.getTotalLength()/2);
      const grip=bendAt(i,bend!==undefined?Number(bend):routes[i].knots.length?0:undefined,p.x,p.y);
      remember();clearSelection();cable=i;
      moveBend(i,grip,grip.point[0]+dx*step,grip.point[1]+dy*step);
      render();focus='[data-bend="'+grip.slot+'"]';
    } else if(bend!==undefined && ["Backspace","Delete"].includes(e.key)) {
      e.preventDefault();removeBend(Number(bend));focus='[data-wire="'+i+'"]';
    } else if(id && ["Delete","Backspace"].includes(e.key)) {
      e.preventDefault(); remove(id);
    } else if(id && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const [dx,dy]=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key];
      const p=part(id), step=e.shiftKey?30:10, q=position(p,p.x+dx*step,p.y+dy*step);
      if(fits(p,...q)) {remember(); clearSelection(); [p.x,p.y]=q;render();}
    } else return;
    const dest=focus?board.querySelector(focus):pin?board.querySelector('[data-pin="'+pin+'"]'):id?board.querySelector('[data-part="'+id+'"]'):null;
    (dest||$("viewport")).focus({preventScroll:true});
  });

  document.addEventListener("keydown",e=>{
    if(document.querySelector("dialog[open]")) return;
    if(e.key==="Escape"){
      if(gesture){interrupt();return;}
      if(start||selected||cable>=0||adjust){adjust=false;clearSelection();render();}
      else if(document.body.classList.contains("expand")) setFull(false);
    }else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"&&!e.target.closest("select,input")){
      e.preventDefault(); $(e.shiftKey?"redo":"undo").click();
    }
  });
  function setFull(b) {
    document.body.classList.toggle("expand",b);
    $("full").setAttribute("aria-pressed",String(b));
    $("full").title=b?"全画面を終了":"全画面";
    $("full").setAttribute("aria-label",$("full").title);
  }
  $("full").onclick=()=>{
    const on=!document.body.classList.contains("expand");
    setFull(on);
    if(on) {
      document.documentElement.requestFullscreen?.().catch(()=>{});
      window.scrollTo(0,0);
    } else if(document.fullscreenElement) document.exitFullscreen();
  };
  document.addEventListener("fullscreenchange",()=>setFull(!!document.fullscreenElement));
  $("zoom").onclick=()=>{
    const wrap=$("viewport"), large=wrap.classList.toggle("enlarged");
    $("zoom").setAttribute("aria-pressed",String(large));
    $("zoom").title=large?"配線台の全体を表示":"配線台を拡大";
    $("zoom").setAttribute("aria-label",$("zoom").title);
    wrap.scrollLeft=(wrap.scrollWidth-wrap.clientWidth)/2;
    wrap.scrollTop=(wrap.scrollHeight-wrap.clientHeight)/2;
  };
  $("motion").checked=!reduced.matches;
  $("motion").onchange=redraw;
  $("showValues").checked=query.get("values")!=="hide";
  $("showValues").onchange=()=>{
    // Keep the circuit live. Also clear the previous measurement from the closed warning.
    if(result?.fault?.type==="over") trip(result.fault);
    else $("reason").textContent="";
    render();
  };
  const reader=window.MeterReading({
    showMark,clearMark,
    measurement(id){
      const gauge=result?.meters[id], socket=M.socket(data(),id);
      return {socket,reading:live() && gauge?.connected ? gauge.reading : null};
    },
    mask(on) {
      if(practiceOpen===on) return;
      practiceOpen=on;
      render();
    }
  });
  $("lens").onclick=()=>{
    if(result?.fault)return;
    const preferred=selected==="M"||selected==="V"?selected:active.goal;
    const other=preferred==="M"?"V":"M";
    reader.open(part(preferred)||!part(other)?preferred:other,false);
  };
  $("practice").onclick=()=>{
    if(!result?.fault) reader.open(active.goal,true);
  };
  $("how").onclick=()=>{clearMark();$("help").showModal();};
  $("wiring").onclick=()=>{clearMark();list();$("leads").showModal();};
  $("alert").addEventListener("close",clearAlert);
  for(const el of document.querySelectorAll("[data-close]")) el.onclick=()=>el.closest("dialog").close();
  $("power").onclick=power; $("hint").onclick=hint; $("next").onclick=next;
  $("reset").onclick=()=>reset(); $("remove").onclick=()=>remove(selected);
  $("undo").onclick=()=>restore("past","future");
  $("redo").onclick=()=>restore("future","past");
  $("cancel").onclick=()=>{disconnect();render();};
  function startWith(wired) {
    const target=onTask()?active.target:null, goal=onTask()?active.goal:null;
    prewired=wired;
    choose(taskName,target,goal);
  }
  $("task").onclick=()=>startWith(false);
  $("wired").onclick=()=>startWith(true);
  $("current").onclick=()=>choose(taskName,null,"M");
  $("voltage").onclick=()=>choose(taskName,null,"V");
  for(const name of layouts) $(name).onclick=()=>choose(name,undefined,sessions[slot(name)]?.goal||active.goal);
  for(const btn of document.querySelectorAll(".arrangements button,[data-pick]")) {
    btn.insertAdjacentHTML("afterbegin",D.symbol(btn.id));
    const kind=btn.dataset.pick;
    if(!kind)continue;
    btn.onpointerdown=e=>gestureStart(e,btn);
    btn.onclick=e=>{
      if(e.detail && suppressClick===kind){suppressClick="";return;}
      const id={amp:"M",volt:"V"}[kind];
      if(part(id)) selectPart(id);
      else place(kind);
    };
  }
  for(const id of ["M","V"]) {
    const range=$("range"+id);
    for(const side of M.sides(id)) {
      const token=id+side, btn=document.createElement("button");
      btn.dataset.jack=token;
      btn.style.setProperty("--jack",D.leads[token]);
      btn.setAttribute("aria-label",D.name(token)+"を選択");
      const mark=document.createElement("i");
      mark.textContent=side==="L"?"＋":"−";
      btn.append(mark, side==="L"?"共通":D.fmt(id,M.jackValue(token)).replace(" ",""));
      btn.onclick=()=>pin(token);
      range.append(btn);
    }
  }
  for(let i=0;i<26;i++) {
    const ray=document.createElement("i");
    ray.style.setProperty("--angle",i*360/26+"deg");
    ray.style.setProperty("--dist",130+(i%4)*42+"%");
    $("burst").append(ray);
  }
  const layout=layouts.includes(query.get("circuit"))?query.get("circuit"):"single";
  const target=["A","B","C"].includes(query.get("lamp"))?query.get("lamp"):"";
  choose(layout,target,query.get("measure")==="voltage"?"V":"M");
  if(query.get("mode")==="practice") $("practice").click();
})();
