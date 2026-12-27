(function () {
  const scriptURL = document.currentScript.src;
  const pathMatch = location.pathname.match(/\/simulators\/([a-z0-9-]+)\//);
  if (pathMatch) {
    document.documentElement.dataset.sim = pathMatch[1];
    // A slow catalog request must not leave the browser looking at /favicon.ico.
    if (!document.querySelector('link[rel~="icon"]')) {
      const icon = document.createElement("link");
      icon.rel = "icon";
      icon.href = new URL("favicon-32.png",scriptURL).href;
      document.head.append(icon);
    }
    // Start the menu data while the lesson code is loading, including under a subpath.
    if (/^https?:$/.test(location.protocol))
      window.physicsCatalogRequest = fetch(new URL("../data/simulators.json",scriptURL)).catch(() => null);
    for (const path of ["../3d/topics.js","catalog-data.js"]) {
      const script = document.createElement("script");
      script.async = false;
      script.src = new URL(path,scriptURL).href;
      document.head.append(script);
    }
  }
  function resolveBasePath() {
    // The common script is under /assets/, while each simulator page is two
    // levels below the catalog. Resolve from the page, not from this script.
    return new URL("../../", window.location.href).pathname;
  }

  function createShell(options) {
    const title = options?.title ?? document.title ?? "物理シミュレーター";
    const subtitle = options?.subtitle ?? "";
    const basePath = options?.basePath ?? resolveBasePath();

    const header = document.createElement("div");
    header.className = "sim-shell-header";

    const inner = document.createElement("div");
    inner.className = "sim-shell-inner";

    const home = document.createElement("a");
    home.className = "sim-shell-back";
    home.href = basePath;
    home.textContent = "一覧へ";

    const text = document.createElement("div");
    text.className = "sim-shell-title";

    const heading = document.createElement("div");
    heading.className = "sim-shell-heading";
    heading.textContent = title;
    text.append(heading);

    if (subtitle) {
      const note = document.createElement("div");
      note.className = "sim-shell-subtitle";
      note.textContent = subtitle;
      text.append(note);
    }

    inner.append(home, text);
    header.append(inner);
    document.body.prepend(header);
  }

  function observeLab(root, redraw) {
    const panel = root.querySelector(".lab-panel");
    const head = root.querySelector(".lab-stage-head");
    const pair = root.querySelector(".lab-compare-pair");
    // Drawing changes the height of the auto-sized previews. Never change
    // that height from inside the callback that is observing those previews.
    let frame=0, pairWidth=-1;
    const observer = new ResizeObserver(entries => {
      let changed=false;
      for (const entry of entries) {
        if (entry.target===pair) {
          if (pairWidth===entry.contentRect.width) continue;
          pairWidth=entry.contentRect.width;
        }
        changed=true;
      }
      if (!changed || frame) return;
      frame=requestAnimationFrame(() => {
        frame=0;
        root.style.setProperty("--panel-height", panel.offsetHeight + "px");
        root.style.setProperty("--head-height", head.offsetHeight + "px");
        redraw?.();
      });
    });
    observer.observe(panel);
    observer.observe(head);
    observer.observe(root.querySelector(".lab-canvas"));
    if (pair) observer.observe(pair);
  }

  // Pair the caption with the control itself. An implicit label around
  // <output> and <input> points to the output, which is also labelable.
  function bindControl(field, input, caption, output, control) {
    input.id = "condition-" + control.key;
    caption.htmlFor = input.id;
    output.htmlFor.add(input.id);
    input.setAttribute("aria-label", control.label);
    caption.addEventListener("click", () => input.focus({ preventScroll: true }));
    field.append(input);
  }

  function conditionValue(control, value) {
    if (control.type === "select") {
      const option = control.options.find(([key]) => String(key) === String(value));
      return option ? option[1] : String(value);
    }
    return String(value) + (control.unit || "");
  }

  const setText = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };

  function updateReadouts(container, metrics) {
    while (container.children.length > metrics.length) container.lastChild.remove();
    metrics.forEach(({label, value}, i) => {
      let row = container.children[i];
      if (!row) {
        row = document.createElement("div");
        row.className = "lab-readout";
        row.append(document.createElement("span"), document.createElement("strong"));
        container.append(row);
      }
      setText(row.firstChild, label);
      setText(row.lastChild, String(value));
    });
  }

  function conditionComparison(root, scenario, state, redraw) {
    const make = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      return node;
    };
    const section = make("section", "lab-comparison");
    const save = make("button", "", "今の条件を比較の基準にする");
    save.type = "button";
    const description = make("p");
    const drawings = make("details");
    const summary = make("summary", "", "基準と現在の図を比べる");
    const mode = make("select", "lab-compare-mode");
    mode.setAttribute("aria-label", "比較図の表示");
    for (const [value, text] of [["pair","2枚を並べる"],["before","基準を拡大"],["after","現在を拡大"]]) {
      mode.add(new Option(text, value));
    }
    const pair = make("div", "lab-compare-pair");
    const previews = ["基準", "現在"].map((name, index) => {
      const figure = make("figure");
      const title = make("strong"), result = make("span"), caption = make("figcaption");
      const canvas = make("canvas");
      canvas.setAttribute("role","img");
      canvas.setAttribute("aria-label",name+"の条件の図");
      caption.append(title, result);
      figure.append(caption,canvas);
      pair.append(figure);
      return { name, figure, title, result, canvas };
    });
    const rows = make("div","lab-compare-rows");
    const change = make("p","lab-compare-change");
    drawings.append(summary,mode,pair);
    section.append(save,description,change,drawings,rows);
    root.querySelector(".lab-readouts").after(section);
    const subtitle = root.querySelector(".lab-stage-note"), original = subtitle.textContent;
    subtitle.title = original;
    const inputs = new Map(scenario.controls.map(c => [c.key,document.getElementById("condition-"+c.key)]));
    // Observation time is shared. t/τ is derived from this time, not a setting to save.
    const controls = scenario.controls.filter(c => !(scenario.tau && c.key === "ratio"));
    const initial = {...state};
    let reference = {...initial}, lastRows = "", lastConditions = "", changed = [];
    function describe(saved) {
      description.textContent = (saved ? "基準を記録しました。" : "初めは初期条件が基準です。") +
        "灰色は基準、青は現在の値です。" +
        (scenario.timeRelevant ? (scenario.duration ? "同じ時刻で比べ、先に終わった図は終了時で止めます。" : "同じ経過時間で比べます。") : "");
    }
    function displayMode() {
      pair.dataset.mode = mode.value;
      previews[0].figure.hidden = mode.value === "after";
      previews[1].figure.hidden = mode.value === "before";
    }
    describe(false);
    mode.addEventListener("change", () => { displayMode(); redraw(); });
    drawings.addEventListener("toggle", redraw);
    root.querySelector("[data-action=reset]").addEventListener("click", () => {
      reference = {...initial}; lastConditions = ""; describe(false);
      mode.value="pair"; displayMode();
    });
    save.addEventListener("click", () => {
      reference = {...state}; lastConditions = ""; describe(true); redraw();
    });
    function updateConditions() {
      const key = JSON.stringify(controls.map(c => state[c.key]));
      if (key === lastConditions) return;
      lastConditions = key;
      const enabled = c => scenario.available?.(state,c.key) !== false;
      changed = controls.filter(c => enabled(c) && state[c.key] !== reference[c.key]);
      for (const c of controls) {
        const input = inputs.get(c.key);
        const field = input.closest(".lab-field");
        field.hidden = !enabled(c);
        if (scenario.available) input.disabled = field.hidden;
        const differs = changed.includes(c);
        field.classList.toggle("is-changed", differs);
        const old = conditionValue(c,reference[c.key]);
        field.title = differs ? "基準　"+old : "";
        if (c.type === "range") input.setAttribute("aria-valuetext",conditionValue(c,state[c.key]));
      }
      const diff = changed.map(c => c.label+"　"+conditionValue(c,reference[c.key])+" → "+conditionValue(c,state[c.key]));
      change.hidden = !diff.length;
      setText(change, diff.join("　／　"));
      if (!changed.length) setText(subtitle, original);
    }
    function paint(preview, config, model, at, width, height, draw, focus, ended = false) {
      const {canvas,figure,title,result,name} = preview;
      if (figure.hidden) return;
      const show = changed.length ? changed : controls.slice(0,1);
      const details = scenario.compareTitle?.(config)
        || show.map(c=>c.label+" "+conditionValue(c,config[c.key])).join(" ・ ");
      const item = scenario.compareReading?.(config,focus) || model.metrics.find(m=>m.label===focus) || model.metrics[0];
      setText(title, name+"　"+details+(ended ? "（終了時 "+Number(at.toFixed(3))+" s）" : ""));
      setText(result, item ? item.label+"　"+item.value : "");
      const pixels = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1,2));
      if (!pixels || !width || !height) return;
      const targetH = Math.max(1,Math.round(pixels*height/width));
      if (canvas.width!==pixels || canvas.height!==targetH) {canvas.width=pixels;canvas.height=targetH;}
      const ctx=canvas.getContext("2d");
      ctx.save();
      ctx.clearRect(0,0,pixels,targetH);
      ctx.setTransform(pixels/width,0,0,targetH/height,0,0);
      draw(ctx,width,height,config,at,model);
      ctx.restore();
    }
    const numeric = /^([+−-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?)\s*([^\d=,()]*)$/i;
    function renderRows(entries) {
      const signature=JSON.stringify(entries);
      if (signature===lastRows) return;
      lastRows=signature;
      while (rows.children.length>entries.length) rows.lastChild.remove();
      entries.forEach(([name,oldText,newText],index)=>{
        let row=rows.children[index];
        if(!row){
          row=make("div","lab-compare-row"); row.append(make("span"));
          for (const color of ["#718299","#175aac"]) {
            const track=make("div","lab-compare-track"),bar=make("i");
            track.setAttribute("aria-hidden","true");bar.style.backgroundColor=color;
            track.append(bar); row.append(track);
          }
          rows.append(row);
        }
        setText(row.firstChild,name+"　"+oldText+" → "+newText);
        const old=String(oldText).match(numeric),now=String(newText).match(numeric);
        const values=[old,now].map(m=>Number(m?.[1].replace("−","-")));
        const graph=old && now && old[2]===now[2] && values.every(Number.isFinite);
        const min=Math.min(0,...values),span=Math.max(0,...values)-min || 1;
        values.forEach((value,i)=>{
          const track=row.children[i+1]; track.hidden=!graph;
          if(!graph)return;
          track.style.setProperty("--zero",(-min/span*100)+"%");
          track.firstChild.style.left=((Math.min(value,0)-min)/span*100)+"%";
          track.firstChild.style.width=(Math.abs(value)/span*100)+"%";
        });
      });
    }
    return function update(result, time, width, height, draw) {
      updateConditions();
      if (!changed.length && !drawings.open) { renderRows([]); return; }
      const limit = scenario.duration ? scenario.duration(reference) : Infinity;
      const at = Math.min(time,limit);
      const baseline = changed.length ? scenario.calc(reference,at) : result;
      // Per-frame models are fresh objects. Let a lesson use shared axes
      // without modifying the saved conditions or the calculated values.
      if (changed.length) scenario.shareScale?.(baseline.visual,result.visual);
      const diff = [];
      for (const item of result.metrics) {
        const old = baseline.metrics.find(m=>m.label===item.label);
        if (old && item.value !== old.value) diff.push([item.label,old.value,item.value]);
      }
      const focus = scenario.compareFocus?.(state,baseline.metrics,result.metrics)
        || diff[0]?.[0] || result.metrics[0]?.label;
      if (changed.length) {
        const first = changed[0];
        const trigger = first.label+" "+conditionValue(first,reference[first.key])+" → "+conditionValue(first,state[first.key]);
        setText(subtitle, changed.length > 1 ? trigger+"　ほか"+(changed.length-1)+"項目" : trigger);
      }
      if (drawings.open) {
        paint(previews[0],reference,baseline,at,width,height,draw,focus,time > limit);
        paint(previews[1],state,result,time,width,height,draw,focus);
      }
      renderRows(diff);
    };
  }

  window.PhysicsSimShell = { create: createShell, conditionComparison, observeLab, bindControl, updateReadouts };
})();
