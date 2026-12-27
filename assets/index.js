(() => {
  "use strict";
  const catalog = window.PhysicsCatalog;
  const $ = (id) => document.getElementById(id);
  const list = document.querySelector("[data-simulator-list]");
  const search = $("search");
  const version = $("version");
  const subjects = new Map([
    ["すべて", "grid"],
    ["力学", "slope"],
    ["熱力学", "temp"],
    ["波動", "wave"],
    ["電磁気", "magnet"],
    ["原子", "atom"],
    ["天体", "planet"],
    ["数学補助", "root"],
    ["その他", "more"],
  ]);
  const icons = {
    search: "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6",
    heart: "M12 21 3.6 12.6C-1.9 6.9 5.5-.9 11 4.7L12 6l1.2-1.3C19-1 26 7 20.5 12.6Z",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6h5",
    grid: "M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z",
    list: "M3 5h18M3 12h18M3 19h18",
    slope: "M2 19h20V5Z",
    temp: "M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 9v8m1.2 0a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 1 1 2.4 0",
    wave: "M1 12Q6 0 12 12t11 0",
    magnet: "m3 13 8-8a6 6 0 1 1 8.5 8.5l-8 8-3-3 8-8a1.76 1.76 0 0 0-2.5-2.5l-8 8Zm3-3 3 3m2.5 2.5 3 3",
    atom: "M22.5 12c0 5.2-21 5.2-21 0s21-5.2 21 0ZM17 21C12 24-1 5 7 3c5-3 17 16 10 18ZM7 21C2 18 12 0 17 3s-5 21-10 18ZM12 12h.01",
    planet: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM4 13C-6 23 14 15 20 10c4-3 3-5-1-4",
    root: "M2 12h4l4 8 5-16h7",
    more: "M4 12h.1m7.9 0h.1m7.9 0h.1",
    contents: "M2 4c4-1 7-.4 10 2 3-2.4 6-3 10-2v15c-3-1-7-.5-10 1.6C9 18.5 5 18 2 19Zm10 2v14",
    open: "M5 19 19 5M6 5h13v13",
    up: "M5 11 12 4l7 7M12 4v16",
  };
  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "icon " + name);
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", icons[name]);
    svg.append(path);
    return svg;
  }
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  let layout = catalog.get("physics.layout") === "list" ? "list" : "grid";
  let tab, subject, explicitFigure, figure, unit, kind, focus, activeGroup;
  const scope = $("unit"), type = $("kind"), focusOn = $("focus-lab"), toc = $("toc");
  const timeline = ["moving","fixed","direct","1","2","3"];
  const expand = new Map();
  function readAddress() {
    const params = new URLSearchParams(location.hash.slice(1));
    const pref = params.get("version") || catalog.get("simulatorPreferredVersion");
    version.value = Object.hasOwn(catalog.versions, pref) ? pref : "re";
    unit = (params.get("unit") || "").slice(0,48);
    kind = ["new","extended","legacy"].includes(params.get("kind")) ? params.get("kind") : "";
    focus = timeline.includes(params.get("focus")) ? params.get("focus") : "";
    tab = ["labs", "favorites", "recent"].includes(params.get("tab")) ? params.get("tab") : "all";
    subject = subjects.has(params.get("subject")) ? params.get("subject") : "すべて";
    search.value = (params.get("q") || "").slice(0, 100);
    explicitFigure = ["line", "cg"].includes(params.get("figure")) ? params.get("figure") : "";
    figure = explicitFigure || (catalog.get("physics.figure") === "cg" ? "cg" : "line");
    return params.has("back");
  }
  let restoreScroll = readAddress();
  let items = [];
  const byId = new Map(), cards = new Map(), painted = new WeakSet();
  let favorites = [];
  let drawings;
  function loadDrawings() {
    if (!drawings) drawings = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "./assets/previews.js";
      script.onload = () => resolve(window.drawPhysicsPreview);
      script.onerror = () => { drawings = null; resolve(null); };
      document.head.append(script);
    });
    return drawings;
  }
  async function paint(canvas) {
    const draw = await loadDrawings();
    if (!canvas.isConnected || painted.has(canvas)) return;
    if (draw) {
      draw(canvas, canvas.dataset.preview);
      painted.add(canvas);
    }
  }
  if (figure === "line") loadDrawings();
  const previews = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        previews.unobserve(target);
        if (!target.isConnected || painted.has(target)) continue;
        if (target.tagName === "IMG") {
          const id = target.dataset.preview;
          target.onload = () => painted.add(target);
          target.onerror = () => {
            const canvas = el("canvas", "preview");
            canvas.dataset.preview = id;
            canvas.setAttribute("aria-hidden", "true");
            target.replaceWith(canvas);
            paint(canvas);
          };
          target.src = (id.startsWith("exp-") ? "./simulators/experiments/cg/" : "./assets/cg/") + encodeURIComponent(id) + ".webp";
        } else {
          paint(target);
        }
      }
    },
    { rootMargin: "340px" },
  );

  function updateAddress() {
    const state = new URLSearchParams();
    if (subject !== "すべて") state.set("subject", subject);
    if (tab !== "all") state.set("tab", tab);
    if (unit) state.set("unit", unit);
    if (kind) state.set("kind", kind);
    if (focus) state.set("focus",focus);
    if (search.value) state.set("q", search.value);
    if (version.value !== "re") state.set("version", version.value);
    if (figure === "cg" || explicitFigure === "line") state.set("figure", figure);
    const hash = state.size ? "#" + state : "";
    if (location.hash !== hash) history.replaceState(null, "", location.pathname + location.search + hash);
  }
  function heartState(button, item) {
    const selected = favorites.includes(item.id);
    button.setAttribute("aria-pressed", String(selected));
    button.title = item.title + (selected ? "をお気に入りから外す" : "をお気に入りに追加");
    button.setAttribute("aria-label", button.title);
  }
  // Short classroom prompts for long catalog descriptions. Full descriptions
  // and model names still participate in keyword search.
  const prompts = {
    momentum: "衝突の前後で、2台の台車の運動量の和を比べます。",
    restitution: "反発係数を変えると、球はどの高さまで跳ね返るでしょうか。",
    "relative-velocity": "同じ車の動きを、道路から見た場合と隣の車から見た場合で比べます。",
    "uniform-circular-motion": "半径と周期を変え、速度と向心加速度の矢印を追います。",
    "ellipse-string": "ひもの長さを保ってペンを動かし、楕円を描きます。",
    "car-vertical-throw": "車内で真上に投げた球は、道路から見るとどんな軌道を描くでしょうか。",
    projectile: "初速度と角度を変え、最高点と着地点の変化を追います。",
    pendulum: "糸の長さや振れ角を変え、振り子が往復する時間を比べます。",
    "spring-oscillation": "ばねの本数や向きを変え、つり合いの位置と周期を比べます。",
    "galton-board": "左右に分かれながら落ちる球が、下にどんな分布をつくるかを見ます。",
    "dice-roll": "振る回数を増やし、各目が出る割合の変化を追います。",
    bowling: "手の位置と投げる角度を変え、ボールが通る板の位置を調べます。",
    "spring-horizontal": "摩擦を変え、振幅が小さくなる様子をグラフで追います。",
    "spring-vertical": "おもりの位置と、速さや力の変化を見比べます。",
    "double-spring": "左右のばねの硬さを変えると、振動はどう変わるでしょうか。",
    ladder: "人がはしごを上るとき、壁と床から受ける力の変化を追います。",
    "inclined-block": "斜面を傾けると、物体は滑るでしょうか。先に倒れるでしょうか。",
    "center-of-mass-disk": "穴の位置と大きさを変え、重心のずれと円板の傾きを追います。",
    "rod-tension": "おもりの位置や糸の角度を変え、糸の張力を比べます。",
    "pulley-work": "同じ高さまで持ち上げるときの力と、引くひもの長さを比べます。",
    "resultant-velocity": "船の速度と川の流れを合成し、対岸のどこに着くかを調べます。",
    "loop-coaster": "出発する高さを変え、車体がレールから離れる条件を探ります。",
    wave: "波形の移動と、決めた位置での振動を同時に見ます。",
    "wave-reflection": "同じ波を自由端と固定端に送り、反射した波の向きを比べます。",
    "circular-wave": "円周上の点の高さを横に書き出して、正弦波ができる様子を追います。",
    "air-column-resonance": "管口の空気の動きと、開口端補正による腹の位置の変化を追います。",
    "radiation-shielding": "紙やアルミ板に当てて、α線・β線・γ線の進み方を比べます。",
    "light-rgb": "赤・緑・青の光の強さを変え、重なった場所の色を調べます。",
    "gas-molecule": "温度を変え、分子の動きと速さの分布を見比べます。",
    "ideal-gas-process": "等温・定圧・定積・断熱の各変化を、ピストンとグラフで比べます。",
    "planet-retrograde": "地球と惑星の位置の変化から、逆行して見える時期を探します。",
    venus: "太陽・地球・金星の位置と、金星の満ち欠けや見かけの大きさを比べます。",
    "function-graph": "関数を入力し、式とグラフの形を見比べます。",
    "reverse-belt": "周囲と自分のペースの差が、順位にどう表れるかを見ます。",
    "doppler-effect": "音源と観測者を動かし、波面の間隔と受け取る波の数を比べます。",
    "coil-ring-induction": "コイルの電流やリングの位置を変え、誘導電流と磁場の向きを追います。",
  };
  function card(item) {
    const recentMode = tab === "recent" && version.value === "re" && catalog.get("physics.last." + item.id);
    const primary = catalog.primary(item, recentMode || version.value);
    // Keep a single card per lesson. A new search does not redraw the same previews.
    const key = figure + ":" + version.value + ":" + primary;
    const cached = cards.get(item.id);
    if (cached?.key === key) {
      heartState(cached.save, item);
      const art = cached.node.querySelector(".preview");
      if (!painted.has(art)) previews.observe(art);
      return cached.node;
    }
    const node = el("article", "sim-card");
    node.dataset.simulatorId = item.id;
    const link = el("a", "lesson is-primary");
    link.href = item.routes[primary];
    const display = item.labId ? item.labId + " " + item.title + (item.standalone3D ? "（3D）" : "") : item.title + "（" + catalog.versions[primary] + "）";
    link.setAttribute("aria-label", display);
    const art = el(figure === "cg" ? "img" : "canvas", "preview");
    if (figure === "cg") {
      art.alt = "";
      art.width = 640;
      art.height = 320;
      art.decoding = "async";
    }
    art.dataset.preview = item.id;
    art.setAttribute("aria-hidden", "true");
    link.append(art);
    previews.observe(art);
    const title = el("h3", "", item.title);
    title.append(icon("open"));
    const summary = el("p", "description", prompts[item.id] || item.purpose);
    const body = el("div", "summary");
    if(item.labId){
      node.dataset.labId=item.labId;
      const top=el("div","lab-label");
      top.append(el("b","",item.labId),el("span","",item.unit));
      if(item.standalone3D) top.append(el("b","in-space","3D"));
      body.append(top);
      summary.textContent=item.prompt||item.purpose;
    }
    body.append(title, summary);
    link.append(body);
    const save = el("button", "save");
    save.append(icon("heart"));
    heartState(save, item);
    save.onclick = () => {
      catalog.toggle(item.id);
      favorites = catalog.ids("physics.favorites");
      if (tab === "favorites") {
        const next = node.nextElementSibling || node.previousElementSibling;
        render();
        const sibling = [...list.children].find((n) => n.dataset.simulatorId === next?.dataset.simulatorId);
        (sibling?.querySelector(".save") || $("results")).focus({ preventScroll: true });
      } else heartState(save, item);
    };
    node.append(link, save);
    const variants = el("div", "variants");
    if (!item.labId && (Object.keys(item.routes).length > 1 || item.standalone3D)) {
      for (const [key, href] of Object.entries(item.routes)) {
        const a = el("a", key === primary ? "selected" : "", catalog.versions[key]);
        a.href = href;
        a.setAttribute("aria-label", item.title + "の" + a.textContent);
        variants.append(a);
      }
      node.append(variants);
    }
    if(expand.has(item.id)){
      const follow=el("div","follow");
      follow.setAttribute("aria-label","発展実験");
      for(const lab of expand.get(item.id)){
        const a=el("a","",lab.labId);
        a.append(el("span","",lab.title));
        a.href=lab.routes[catalog.primary(lab,version.value)];
        a.title="発展実験　"+lab.title;
        a.setAttribute("aria-label",lab.labId+" "+lab.title);
        follow.append(a);
      }
      node.append(follow)
    }
    if(item.parent){
      const parent=byId.get(item.parent);
      const a=el("a","parent-link","元の教材　"+item.parentTitle);
      a.href=parent.routes[catalog.primary(parent,version.value)];
      node.append(a)
    }
    cards.set(item.id, {key,node,save});
    return node;
  }
  function press(selector, key, value) {
    document
      .querySelectorAll(selector)
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[key] === value)));
  }
  function resetView() {
    subject = "すべて";
    tab = "all";
    unit = kind = focus = "";
    search.value = "";
    version.value = "re";
    catalog.set("simulatorPreferredVersion", "re");
    render();
    search.focus();
  }
  function render() {
    previews.disconnect();
    const recent = catalog.ids("physics.recent");
    favorites = catalog.ids("physics.favorites");
    let selection = items;
    if (tab === "labs") {
      selection = items.filter(it=>it.labId);
      if (!selection.some(it=>it.subject===subject)) subject="すべて";
    }
    else if (tab !== "all") {
      const order = tab === "recent" ? recent : favorites;
      selection = order.map((id) => byId.get(id)).filter(Boolean);
    }
    if (subject !== "すべて") selection = selection.filter((item) => item.subject === subject);
    const units=[...new Set(selection.map(x=>x.unit))].sort((a,b)=>catalog.unitRank(a)-catalog.unitRank(b));
    if(!units.includes(unit))unit="";
    if(tab!=="labs")focus="";
    if(tab==="labs"&&kind==="legacy")kind="";
    $("refine").hidden=!(subject!=="すべて"||tab==="labs"||unit||kind||focus);
    $("labFocus").hidden=$("only-3d").hidden=tab!=="labs";
    $("edition").hidden=tab==="labs";
    $("lab-space").checked=version.value==="3d";
    const options=["",...units];
    if(scope.dataset.values!==JSON.stringify(options)){
      scope.replaceChildren(...options.map(v=>new Option(v||"すべての単元",v)));
      scope.dataset.values=JSON.stringify(options);
    }
    scope.value=unit; type.value=kind; focusOn.value=focus;
    type.options[1].disabled=type.options[1].hidden=tab==="labs";
    if(unit)selection=selection.filter(it=>it.unit===unit);
    if(kind)selection=selection.filter(it=>kind==="legacy"?!it.labId:kind==="new"?it.labId&&!it.parent:it.parent);
    if(focus)selection=selection.filter(it=>focus==="moving"?it.hasTime:focus==="fixed"?!it.hasTime:focus==="direct"?it.hasMeasure:it.stage===focus);
    for(const b of $("subjects").children)b.hidden=tab==="labs"&&["天体","数学補助","その他"].includes(b.dataset.subject);
    if (version.value === "3d") selection = selection.filter((item) => item.routes["3d"]);
    selection = catalog.search(selection, search.value);
    press("[data-tab]", "tab", tab);
    press("[data-subject]", "subject", subject);
    press("[data-layout]", "layout", layout);
    press("[data-figure]", "figure", figure);
    list.dataset.layout = layout;
    const title = tab === "labs" ? "実験室" : tab === "recent" ? "最近見た教材" : tab === "favorites" ? "お気に入り" : "すべての教材";
    $("heading").textContent = search.value.trim()
      ? "検索結果"
      : subject !== "すべて"
        ? subject
        : version.value === "3d"
          ? "3D版"
          : title;
    document.querySelector("[data-simulator-count]").textContent = selection.length + "件";
    const filters = $("filters");
    filters.replaceChildren();
    if (tab === "recent" && recent.length) {
      const clear = el("button", "reset", "履歴を消す");
      clear.onclick = () => {
        if (!confirm("このブラウザで最近見た教材の履歴を消しますか？")) return;
        for (const id of recent) catalog.set("physics.last." + id, "");
        catalog.set("physics.recent", "[]");
        render();
      };
      filters.append(clear);
    }
    if (search.value || version.value === "3d" || subject !== "すべて" || unit || kind || focus) {
      const reset = el("button", "reset", "絞り込みを解除");
      reset.onclick = () => {
        subject="すべて"; unit=kind=focus=search.value="";
        version.value="re"; catalog.set("simulatorPreferredVersion","re");render();search.focus();
      };
      filters.append(reset);
    }
    list.replaceChildren(...selection.map(card));
    if (!selection.length) {
      const message =
        tab === "favorites" && !favorites.length
          ? "ハートを押すと、ここからすぐに開けます。"
          : tab === "recent" && !recent.length
            ? "開いた教材が新しい順にここに並びます。"
            : "該当する教材がありません。検索語や分野を変えてみてください。";
      const empty = el("div", "empty", message);
      const wider=search.value.trim()&&catalog.search(items,search.value);
      if(wider?.length===1&&catalog.experimentNumber(search.value)){
        const x=wider[0], open=el("a","reset direct-lab",x.labId+"　"+x.title+" を開く");
        open.href=x.routes[catalog.primary(x,version.value)];
        empty.replaceChildren(document.createTextNode("この番号の実験は現在の絞り込みの範囲外です。"),open);
      }else if(wider?.length){
        const within=el("button","reset","全分野の "+wider.length+" 件を表示");
        within.onclick=()=>{
          subject="すべて";unit=kind=focus="";tab="all";version.value="re";render();search.focus();
        };
        empty.replaceChildren(document.createTextNode("絞り込みの範囲外に該当する教材があります。"),within);
      }
      const back = el("button", "reset", "すべての教材を見る");
      back.onclick = resetView;
      empty.append(back);
      list.append(empty);
    }
    updateAddress();
  }

  for (const node of document.querySelectorAll("[data-icon]")) node.prepend(icon(node.dataset.icon));
  for (const [name, symbol] of subjects) {
    const b = el("button", "", name);
    b.dataset.subject = name;
    b.prepend(icon(symbol));
    b.onclick = () => {
      subject = name; unit="";
      render();
    };
    $("subjects").append(b);
  }
  for (const b of document.querySelectorAll("[data-tab]")) {
    b.onclick = () => {
      tab = b.dataset.tab;
      unit=kind=focus="";
      subject = "すべて";
      search.value = "";
      if (version.value === "3d") {
        version.value = "re";
        catalog.set("simulatorPreferredVersion", "re");
      }
      render();
    };
  }
  for (const b of document.querySelectorAll("[data-layout]")) {
    b.onclick = () => {
      layout = b.dataset.layout;
      catalog.set("physics.layout", layout);
      render();
    };
  }
  for (const button of document.querySelectorAll("[data-figure]")) {
    button.onclick = () => {
      figure = button.dataset.figure;
      catalog.set("physics.figure", figure);
      render();
    };
  }
  version.onchange = () => {
    catalog.set("simulatorPreferredVersion", version.value);
    render();
  };
  $("lab-space").onchange=()=>{version.value=$("lab-space").checked?"3d":"re";render()};
  search.oninput = render;
  scope.onchange=()=>{unit=scope.value;render()};
  type.onchange=()=>{kind=type.value;render()};
  focusOn.onchange=()=>{focus=focusOn.value;render()};
  // A skip link moves focus within the list without replacing a shared filter URL.
  document.querySelector("a.skip").onclick = (event) => {
    event.preventDefault();
    $("results").focus({ preventScroll: true });
    $("results").scrollIntoView();
  };
  window.addEventListener("hashchange", () => {
    if (location.hash === "#results") return;
    restoreScroll = readAddress();
    if (items.length) showAddress();
  });
  function showAddress() {
    render();
    if (restoreScroll) {
      const previous = catalog.get("physics.tocReturn",true);
      if(previous){
        catalog.set("physics.tocReturn","",true);
        try{openIndex(JSON.parse(previous))}catch{ /* invalid local selection */ }
      }
      const y = Number(catalog.get("physics.scroll", true));
      if (Number.isFinite(y)) requestAnimationFrame(() => scrollTo(0, y));
    }
  }
  document.addEventListener("keydown", (event) => {
    if (toc.open || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "/" && document.activeElement !== search) {
      event.preventDefault();
      search.focus();
      search.select();
    } else if (event.key === "Enter" && event.target === search) {
      list.querySelector(".lesson, .direct-lab")?.click();
    }
  });
  $("to-top").onclick = () => {
    window.scrollTo(0, 0);
    search.focus({ preventScroll: true });
  };
  window.addEventListener(
    "scroll",
    () => {
      $("jump-toc").hidden = $("to-top").hidden = scrollY < 450;
    },
    { passive: true },
  );
  const book=$("toc-items"), query=$("toc-search"), onlyLabs=$("toc-labs"), spatial=$("toc-space");
  const jump=$("toc-unit"), order=[...subjects.keys()];
  function drawIndex(){
    const group=activeGroup;
    const current=items.filter(it=>(!onlyLabs.checked||it.labId)&&(!spatial.checked||it.routes["3d"])&&
      (group==="すべて"||it.subject===group));
    const names=[...new Set(current.map(it=>it.unit))].sort((a,b)=>catalog.unitRank(a)-catalog.unitRank(b));
    const prior=jump.value;
    jump.replaceChildren(new Option("すべての単元",""),...names.map(n=>new Option(n,n)));
    if(names.includes(prior))jump.value=prior;
    const found=catalog.search(current.filter(it=>!jump.value||jump.value===it.unit),query.value);
    if(!query.value.trim())found.sort((a,b)=>order.indexOf(a.subject)-order.indexOf(b.subject)||catalog.unitRank(a.unit)-catalog.unitRank(b.unit));
    const grouped=new Map();
    for(const x of found){
      const key=x.subject+"　"+x.unit;
      if(!grouped.has(key))grouped.set(key,[]);
      grouped.get(key).push(x);
    }
    book.replaceChildren();
    const single=grouped.size===1;
    book.classList.toggle("single-unit",single);
    let volume,sectionName;
    for(const [name,arr] of grouped){
      if(!volume||sectionName!==arr[0].subject){
        sectionName=arr[0].subject;
        volume=el("div","volume");book.append(volume);
      }
      const part=el("section"), head=el("button","toc-unit");
      head.append(el("b","",name),el("span","",arr.length+"件 ›"));
      head.title="この単元のカードを見る";
      head.onclick=()=>{
        toc.close();unit=arr[0].unit;subject=arr[0].subject;tab=onlyLabs.checked?"labs":"all";
        kind=focus=search.value="";version.value=spatial.checked?"3d":"re";render();
        $("results").focus({preventScroll:true});$("results").scrollIntoView();
      };
      part.append(head);
      for(const x of arr){
        const a=el("a"),primary=catalog.primary(x,spatial.checked?"3d":version.value==="3d"?"re":version.value);
        a.href=x.routes[primary];
        a.append(el("b",x.labId?"":"previous",x.labId||"◆"),el("span","toc-name",x.title));
        if(single)a.append(el("span","toc-question",x.prompt||x.purpose||x.physicsModel||""));
        if(x.routes["3d"])a.append(el("small","","3D"));
        part.append(a)
      }
      volume.append(part)
    }
    if(!found.length)book.append(el("p","empty","該当する教材がありません。分野やチェックを外して探せます。"));
    book.scrollTop=0;
    for(const b of $("toc-subjects").children)b.setAttribute("aria-pressed",String(group===b.dataset.section));
  }
  for(const name of subjects.keys()){
    const b=el("button","",name);b.dataset.section=name;
    b.onclick=()=>{activeGroup=name;jump.value="";drawIndex()};$("toc-subjects").append(b);
  }
  function openIndex(prev){
    activeGroup=subjects.has(prev?.section)?prev.section:subject;
    query.value=prev?.q?.slice?.(0,96)||"";
    onlyLabs.checked=prev?.labs??(tab==="labs");spatial.checked=prev?.space??(version.value==="3d");
    jump.replaceChildren(new Option("",""),new Option(prev?.unit||"",prev?.unit||"",false,true));
    drawIndex();if(!toc.open)toc.showModal();
    $("toc-close").focus({preventScroll:true});if(prev)book.scrollTop=Number(prev.scroll)||0;
  }
  $("open-toc").onclick=$("jump-toc").onclick=()=>openIndex();
  $("toc-close").onclick=()=>toc.close();
  jump.onchange=drawIndex;
  query.oninput=()=>{
    if(catalog.experimentNumber(query.value)){activeGroup="すべて";jump.value="";spatial.checked=false}
    drawIndex()
  };
  query.onkeydown=event=>{
    if(event.key==="Enter"&&!event.isComposing)book.querySelector("a")?.click();
    if(event.key==="Escape"&&query.value){event.preventDefault();query.value="";drawIndex()}
  };
  onlyLabs.onchange=spatial.onchange=drawIndex;
  toc.addEventListener("click",ev=>{
    if(ev.target===toc){
      const r=toc.getBoundingClientRect();
      if(ev.clientX<r.left||ev.clientY<r.top||ev.clientX>r.right||ev.clientY>r.bottom)toc.close();
    }
  });
  book.addEventListener("click",ev=>{
    if(!ev.target.closest("a"))return;
    catalog.set("physics.return",location.hash,true);catalog.set("physics.scroll",String(scrollY),true);
    catalog.set("physics.tocReturn",JSON.stringify({section:activeGroup,unit:jump.value,q:query.value,labs:onlyLabs.checked,space:spatial.checked,scroll:book.scrollTop}),true);
  });
  list.addEventListener("click", (event) => {
    const a = event.target.closest("a");
    if (!a) return;
    catalog.set("physics.tocReturn","",true);
    catalog.set("physics.return", location.hash, true);
    catalog.set("physics.scroll", String(scrollY), true);
  });
  catalog
    .load()
    .then((data) => {
      const order = [...subjects.keys()];
      for(const item of data) byId.set(item.id,item);
      for(const item of data) if(item.parent){
        if(!expand.has(item.parent))expand.set(item.parent,[]);
        expand.get(item.parent).push(item);
      }
      items = data.sort((a, b) => order.indexOf(a.subject) - order.indexOf(b.subject));
      showAddress();
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) render();
      });
      window.addEventListener("storage", (event) => {
        if (["physics.favorites", "physics.recent"].includes(event.key)) render();
      });
    })
    .catch((error) => {
      console.error(error);
      const retry = el("button", "reset", "再読み込み");
      retry.onclick = () => location.reload();
      list.replaceChildren("一覧を読み込めませんでした。", retry);
    });
})();
