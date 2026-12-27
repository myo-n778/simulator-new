(() => {
  "use strict";
  const base = new URL("../", document.currentScript.src);
  // Legacy pages without an icon otherwise ask the origin for /favicon.ico.
  // Use this catalogue's own location so the same page works below a subpath.
  if (!document.querySelector('link[rel~="icon"]')) {
    const icon = document.createElement("link");
    icon.rel = "icon";
    icon.type = "image/png";
    icon.sizes = "32x32";
    icon.href = new URL("assets/favicon-32.png", base).href;
    document.head.append(icon);
  }
  const fallback = new Map(),
    blocked = new Set();

  // A shared classroom browser may disallow persistent storage.
  function get(key, session = false) {
    if (blocked.has(key)) return fallback.get(key);
    try {
      return (session ? sessionStorage : localStorage).getItem(key) ?? fallback.get(key);
    } catch {
      return fallback.get(key);
    }
  }
  function set(key, value, session = false) {
    fallback.set(key, value);
    try {
      (session ? sessionStorage : localStorage).setItem(key, value);
      blocked.delete(key);
    } catch {
      blocked.add(key);
    }
  }
  function ids(key) {
    try {
      const stored = JSON.parse(get(key) || "[]");
      if (Array.isArray(stored)) return [...new Set(stored.filter((id) => typeof id === "string"))];
    } catch {
      /* Invalid local data is ignored. */
    }
    return [];
  }
  function toggle(id) {
    const list = ids("physics.favorites");
    const adding = !list.includes(id);
    set("physics.favorites", JSON.stringify(adding ? [id, ...list] : list.filter((item) => item !== id)));
    return adding;
  }
  function record(id, version) {
    const previous = ids("physics.recent").filter((item) => item !== id);
    set("physics.recent", JSON.stringify([id, ...previous].slice(0, 20)));
    set("physics.last." + id, version);
  }
  function normalize(text) {
    return text
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 96))
      .replace(/振り?子/g, "ふりこ")
      .replace(/ばね|発条/g, "ばね")
      .replace(/あるふぁ/g,"α").replace(/べーた(?=線|粒子|崩壊|壊変|$)/g,"β").replace(/がんま/g,"γ")
      .replace(/しゃへい|遮へい/g,"遮蔽").replace(/えっくす線/g,"x線")
      .replace(/定常波/g,"定在波").replace(/切り?換え|切り?替え/g,"切替")
      .replace(/つなぎかえ|繋ぎ替え|繋ぎかえ/g,"つなぎ替え")
      .replace(/天秤|てんびん/g,"天びん").replace(/歯車/g,"はぐるま")
      .replace(/電界/g,"電場").replace(/磁界/g,"磁場")
      .replace(/跳ね返り|はね返り|跳ねかえり/g, "はねかえり")
      .replace(/つり合い|釣り合い|釣合い/g, "つりあい")
      .replace(/[\s・ー\-‐]/g, "");
  }
  const aliases = {
    momentum: "うんどうりょう 運動量保存則 力積 衝突 台車",
    restitution: "はねかえり係数 反ぱつ 落下 弾性衝突",
    "relative-velocity": "相対運動 そうたいそくど",
    "uniform-circular-motion": "遠心力 等速円運動 向心力 えんうんどう",
    "car-vertical-throw": "慣性 鉛直投射 車内 投げ上げ",
    projectile: "放物運動 斜め投げ上げ 投射角 水平投射 自由落下",
    pendulum: "単振動 たんふりこ 振り子 周期",
    "spring-oscillation": "ばね振り子 フックの法則 ばね定数",
    "spring-horizontal": "水平ばね 単振動",
    "spring-vertical": "鉛直ばね 単振動",
    "double-spring": "二本のばね 合成ばね 単振動",
    "inclined-block": "斜面 摩擦力 静止摩擦 動摩擦 垂直抗力",
    "pulley-work": "滑車 かっしゃ 仕事の原理",
    "resultant-velocity": "速度の合成 川 船 流速",
    "loop-coaster": "ジェットコースター 鉛直面 円運動 エネルギー保存",
    "galton-board": "確率 正規分布 二項分布",
    "dice-roll": "さいころ 確率 大数の法則",
    wave: "よこ波 波の式 位相 波形 正弦波",
    "wave-reflection": "波の反射 定在波 定常波",
    "air-column-resonance": "開管 閉管 気柱共鳴 音波 定常波 きちゅう 開口端補正 管口 かいこうたんほせい",
    "radiation-shielding": "α線 アルファ線 あるふぁ β線 ベータ線 べーた γ線 ガンマ線 がんま X線 中性子 紙 アルミ板 アルミニウム 鉛 半価層 放射線 ほうしゃせん 遮へい",
    "light-rgb": "色光 加法混色 減法混色 色の三原色",
    "gas-molecule": "分子運動論 絶対温度 速さの分布",
    "ideal-gas-process": "ボイル シャルル 状態方程式 等温 定圧 定積 断熱 熱力学第一法則",
    gravitation: "引力 重力 軌道 ケプラー 力学",
    "planet-retrograde": "逆行 惑星 太陽系",
    "function-graph": "三角関数 sin cos グラフ",
    "interference-general": "水面波 節線 腹線 二波源",
    "huygens-diffraction": "単スリット 波面 素元波",
    "young-experiment": "二重スリット ダブルスリット 干渉縞",
    "air-wedge-interference": "くさび型 干渉縞",
    "newton-rings": "ニュートン環 干渉縞",
    "coulomb-force": "静電気実験 静電気力 せいでんき クーロン力 反発 引き合う 引きつける 斥力 逆二乗",
    "electric-field-lines": "静電気実験 電界 でんば ベクトル 合成 電場の向き 電気力線 双極子",
    "gauss-law": "静電気実験 ガウスの法則 ガウス面 がうす 電界 面密度 線密度 点電荷 線電荷 面電荷 電気力線 電束 球面 円筒 閉曲面",
    "electric-potential-work": "静電気実験 静電ポテンシャル 電位差 電圧 等電位面 仕事 保存力",
    "parallel-plate-capacitor": "静電気実験 コンデンサ コンデンサー キャパシタ 静電容量 誘電分極 誘電率 コンデンサーのエネルギー",
    "leaf-electroscope": "静電気実験 はくけんでんき 箔検電器 泊検電器 金箔 銀箔 アース 指 静電誘導 誘導帯電 帯電棒",
    "electric-field": "電界 クーロンの法則 点電荷 電気力線 等電位線",
    "meter-lab": "でんりゅうけい でんあつけい 豆電球 まめでんきゅう 電池 乾電池 配線 導線 つなぎかた 接続 計器 回路 直並列 レンジ 最大目盛 極性 端子 ショート 振り切れ 短絡 電流の測り方 電圧の測り方",
    "ohm-water": "水流モデル すいりゅう おーむ 抵抗 豆電球 まめでんきゅう 乾電池 電池 ポンプ 水車 すいしゃ 水位差 高さ 落差 明るさ 直列接続 並列接続 直並列 混合回路 直流回路 電圧降下",
    "dc-circuit": "オームの法則 合成抵抗 電圧降下",
    capacitor: "キャパシタ 電気容量 静電容量 蓄電器",
    "magnetic-lorentz": "磁界 荷電粒子 右手 磁束密度",
    "electromagnetic-induction": "誘導電流 回転コイル 発電 磁界",
    "ac-circuit": "RLC LC 交流 インピーダンス リアクタンス",
    "atomic-spectrum": "水素原子 エネルギー準位 遷移 バルマー系列",
    "radioactive-decay": "放射能 半減期 崩壊",
    calorimetry: "熱容量 融解熱 潜熱 熱平衡",
    "heat-engine": "熱効率 サイクル",
    "string-standing-wave": "定在波 腹 節 倍振動 固有振動 弦の振動",
    "doppler-effect": "音源 観測者 音の高さ 音波 救急車 どっぷら",
    beats: "唸り 振動数の差 音波",
    refraction: "スネルの法則 臨界角 光学",
    "force-and-motion": "ニュートンの法則 F=ma 加速度",
    "mechanical-energy": "エネルギー保存則 仕事",
    "rigid-body-rotation": "力のモーメント 慣性モーメント",
    "air-resistance": "自由落下 終端速度",
    "coupled-pulley-dynamics": "滑車 かっしゃ アトウッド",
    "conical-pendulum": "円すい振り子 えんすいふりこ 張力 円運動",
    "non-inertial-frame": "慣性力 加速 座標系",
    "rigid-equilibrium": "モーメント 力のつり合い",
    "kepler-orbit": "万有引力 惑星 軌道 天体",
    "brownian-diffusion": "分子運動 ランダムウォーク",
    "convex-lens": "光学 焦点 実像 虚像 レンズの公式",
    "spherical-mirror": "凹面鏡 凸面鏡 光学",
    "prism-dispersion": "虹 屈折 光学",
    "sound-intensity": "音圧 dB 音波",
    "forced-resonance": "共鳴 固有振動数",
    "rc-circuit": "コンデンサー 過渡現象 時定数",
    "lr-circuit": "RL回路 コイル 逆起電力 時定数",
    transformer: "トランス 相互誘導",
    "magnetic-field-current": "磁界 直線電流 右ねじ 円形電流",
    "parallel-current-force": "平行導線 引力 斥力",
    "motional-emf": "電磁誘導 導体棒 レンツ ローレンツ力",
    "velocity-selector": "速度フィルター 荷電粒子",
    "hall-effect": "ホール電圧 キャリア",
    "wheatstone-bridge": "ブリッジ回路 検流計",
    "rutherford-scattering": "アルファ粒子 金箔",
    "electron-diffraction": "ドブロイ波 物質波",
    "xray-bragg": "エックス線 結晶 回折",
    "coil-ring-induction": "金属環 円形電流 電磁誘導 誘導磁場 誘導電流 レンツ ファラデー ビオサバール 磁界",
  };
  const subject = (item) =>
    ({ "力学・日常現象": "力学", 熱: "熱力学", "学習・受験": "その他" })[item.category] || item.category;

  const local = base.protocol === "file:";
  let reading;
  function localURL(href) {
    const url = new URL(href, base);
    if (url.origin !== base.origin || url.protocol !== base.protocol || url.host !== base.host ||
        !url.pathname.startsWith(base.pathname))
      throw new Error("教材の経路が不正です");
    // Cloudflare serves the directory form. Avoid a redirect on every experiment.
    if (base.hostname.endsWith(".pages.dev") && url.pathname.endsWith("/index.html"))
      url.pathname = url.pathname.slice(0, -"index.html".length);
    if (local && url.pathname.endsWith("/")) url.pathname += "index.html";
    return url.href;
  }
  async function entries() {
    if (local) {
      if (!window.OfflineSimulators) await new Promise((ok,fail) => {
        const script = document.createElement("script");
        script.src = localURL("simulators/experiments/offline.js");
        script.onload = ok; script.onerror = fail;
        document.head.append(script);
      });
      return window.OfflineSimulators;
    }
    // A fetch preload can be requested twice in WebKit. Consume the original response once.
    const pending = window.physicsCatalogRequest;
    delete window.physicsCatalogRequest;
    const response = await (pending || fetch(new URL("data/simulators.json", base)));
    if (!response?.ok) throw new Error("教材情報を取得できませんでした");
    return response.json();
  }
  function load() {
    if (!reading) reading = entries().then(rows => {
      const in3D = new Map((window.physics3DTopics || []).map(([id, , , path]) => [id, path]));
      return rows.map(item => prepare(item, in3D));
    }).catch(err=>{reading=null;throw err});
    return reading.then(items=>items.slice());
  }
  function prepare(item, in3D) {
      const routes = {};
      if (!item.standalone3D) routes.original = item.route;
      if (item.reRoute) routes.re = item.reRoute;
      if (item.standalone3D) routes["3d"] = item.route;
      else if (in3D.has(item.id)) {
        const path = in3D.get(item.id);
        routes["3d"] = path ? new URL(path, new URL("./3d/", base)).href : "./3d/#" + item.id;
      }
      for (const [key, route] of Object.entries(routes)) {
        routes[key] = localURL(route);
      }
      const words = [
        item.title,
        item.category,
        item.labId, item.unit, item.termsExtra, item.prompt, item.parentTitle,
        item.labId && "実験室 " + item.kind + " 第" + item.stage + "群",
        item.hasTime && "アニメーション 時間変化",
        item.labId && item.parent && "発展",
        subject(item),
        item.purpose,
        item.physicsModel,
        aliases[item.id],
        item.id,
        routes["3d"] && "3D 立体",
        routes.re && "リメイク",
      ].filter(Boolean);
      return { ...item, subject: subject(item), routes, terms: words.map(normalize).join(" ") };
  }
  const versions = { re: "リメイク版", original: "元版", "3d": "3D版" };
  const primary = (item, mode) => (item.routes[mode] ? mode : item.routes.original ? "original" : "3d");
  const unitOrder = ("運動の表し方 落体の運動 力のつり合い 弾性力 摩擦力 圧力と浮力 運動方程式 仕事とエネルギー 運動量と力積 円運動 振動 回転と剛体 万有引力 " +
    "熱量と比熱 熱の移動 状態変化 気体の状態方程式 気体分子運動論 熱力学第一法則 熱機関 " +
    "波の表し方 波の重ね合わせ 定在波 音の性質 音の干渉 音の共鳴 ドップラー効果 光の性質 光の屈折 レンズと鏡 光の干渉と回折 偏光 " +
    "静電気 電場と電位 コンデンサー 直流回路 磁場と電流 荷電粒子 電磁誘導 交流と電気振動 電磁波 半導体 " +
    "電子と電荷 光電効果 光子と物質波 Ｘ線 原子の構造 放射線 放射性崩壊 原子核と質量 天体の運動 作図と関数 確率と統計 受験と学習").split(" ");
  const unitRank = name => unitOrder.includes(name) ? unitOrder.indexOf(name) : unitOrder.length;
  function experimentNumber(str) {
    const m = str.normalize("NFKC").trim().match(/^([mtwea])[\s\-‐ー−]*(\d{1,2})$/i);
    return m ? m[1].toUpperCase()+m[2].padStart(2,"0") : "";
  }
  function search(items, query) {
    const words=query.normalize("NFKC").trim().replace(/(^|[\s,、])([mtwea])\s+(\d{1,2})(?=$|[\s,、])/gi,"$1$2$3").split(/[\s,、　]+/).map(normalize).filter(Boolean);
    let code="";
    const terms=words.filter(w=>{
      const found=experimentNumber(w);
      if(!found || code && code!==found)return true;
      code=found;return false
    });
    const hits = items.filter((item) => (!code||item.labId===code)&&terms.every((term) => item.terms.includes(term)));
    if (terms.length) {
      const key=normalize(query),score = (item) => {
        const title = normalize(item.title);
        if (title === key) return 100;
        if (title.startsWith(key)) return 30;
        const unit = normalize(item.unit||"");
        return terms.reduce((s,t)=>s+(title.includes(t)?6:unit===t?3:unit.includes(t)?2:0),0);
      };
      hits.sort((a,b)=>score(b)-score(a));
    }
    return hits;
  }
  // The same menu is mounted in the original, remake, and standalone lessons.
  // Its controls live in a shadow root to keep lesson-specific keyboard handlers,
  // form queries, and legacy style sheets separate from the catalog.
  function installMenu(items, home, prior) {
    // The six electrostatics pages supply a file-mode comparison button of their own.
    const host = prior || document.createElement("span");
    host.className = "lesson-menu";
    const root = host.shadowRoot || host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      :host { display:inline-flex;align-items:center;gap:5px;font:600 14px/1.45 system-ui,"Hiragino Sans",sans-serif;white-space:nowrap;vertical-align:middle }
      * { box-sizing:border-box }
      button,a,input { font:inherit;letter-spacing:normal }
      button,a { cursor:pointer;color:#114894;text-decoration:none;border-radius:6px }
      button, .version { color:#164d8a;background:#fff;border:1px solid #b9cbe2;min-height:36px;padding:6px 10px;display:inline-flex;align-items:center;justify-content:center }
      :focus-visible { outline:3px solid #1967d2;outline-offset:1px }
      button:hover,a:hover { background:#eaf2ff }
      .save { font:22px/1 system-ui;width:36px }
      .save[aria-pressed=true] { color:#bf2750 }
      dialog { font:16px/1.5 system-ui,"Hiragino Sans",sans-serif;color-scheme:light;width:min(600px,94vw);max-height:88dvh;border:1px solid #b2c3d9;border-radius:12px;background:white;color:#152947;padding:16px;white-space:normal;text-align:left }
      dialog::backdrop { background:#10224265 }
      .head { display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:18px;font-weight:700 }
      .head button,.variants a,.copy { font-size:14px }
      .variants { display:flex;flex-wrap:wrap;gap:8px;margin-top:10px }
      .variants a[aria-current=page] { color:white;background:#144e9f }
      input { margin:12px 0;width:100%;padding:10px;border:1px solid #94abc8;border-radius:6px;background:white;color:#1b2c47 }
      .choices { max-height:47vh;max-height:47dvh;overflow:auto;overscroll-behavior:contain }
      .choices a { display:flex;align-items:center;gap:12px;border-top:1px solid #e3e9ef;padding:11px 8px;min-height:44px }
      .choices a:focus-visible { outline-offset:-3px }
      .choices small { color:#556580;min-width:5em;flex-shrink:0;font-size:13px }
      .choices a[aria-current=page] { color:#182941;font-weight:bold;background:#edf4ff }
      @media(max-width:930px){ :host > .version { display:none } }
      @media(max-width:600px){ :host { gap:4px } button { padding:5px 7px } }
      @media print { :host { display:none } }
    `;
    function node(tag, cls, text) {
      const el = document.createElement(tag);
      el.className = cls;
      if (text) el.textContent = text;
      return el;
    }
    const save = node("button", "save");
    const jump = node("button", "jump", "教材を選ぶ");
    jump.setAttribute("aria-haspopup", "dialog");
    const dialog = node("dialog", "picker");
    dialog.setAttribute("aria-label", "教材を選ぶ");
    const head = node("div", "head", "教材を選ぶ");
    const close = node("button", "", "閉じる");
    head.append(close);
    const variants = node("div", "variants");
    const input = node("input", "");
    input.type = "search";
    input.setAttribute("aria-label", "別の教材を検索");
    input.placeholder = "教材番号・器具・現象で検索";
    input.maxLength = 100;
    const choices = node("div", "choices");
    const share = node("button", "copy", "教材のリンクをコピー");
    share.setAttribute("aria-live", "polite");
    share.onclick = async () => {
      const address = active.routes[version] || active.routes.original;
      try {
        await navigator.clipboard.writeText(address);
        share.textContent = "コピーしました";
      } catch {
        window.prompt("この教材のリンク", address);
      }
    };
    dialog.append(head, variants, input, choices);
    root.append(style, save, jump, dialog);
    const inner = home.closest(".sim-shell-inner");
    if (!inner) host.style.marginInlineStart = "10px";
    if (inner) inner.insertBefore(host, inner.querySelector(".lesson-settings"));
    else home.after(host);
    const is3D = home.hasAttribute("data-catalog-back");
    const byId = new Map(items.map((item) => [item.id, item]));
    let active, version;
    function sync() {
      const saved = ids("physics.favorites").includes(active.id);
      save.setAttribute("aria-pressed", String(saved));
      save.textContent = saved ? "♥" : "♡";
      save.title = saved ? "お気に入りから外す" : "お気に入りに追加";
      save.setAttribute("aria-label", save.title);
    }
    function refresh() {
      const slug = document.documentElement.dataset.sim || home.dataset.catalogBack || location.hash.slice(1);
      active = byId.get(slug) || (is3D && byId.get(window.physics3DTopics[0][0]));
      if (!active) return;
      version = is3D ? "3d" : /\/Remake-/i.test(location.pathname) ? "re" : "original";
      record(active.id, version);
      sync();
      variants.replaceChildren();
      for (const child of [...root.children]) if (child.classList.contains("version")) child.remove();
      for (const [key, href] of Object.entries(active.routes)) {
        if (Object.keys(active.routes).length < 2) break;
        const a = node("a", "version", versions[key]);
        a.href = href;
        if (key === version) a.setAttribute("aria-current", "page");
        else if (!is3D) root.insertBefore(a, save);
        variants.append(a.cloneNode(true));
      }
      if (!local) variants.append(share);
      const related = items.filter(it=>it.parent===active.id);
      for(const item of related) {
        const link=node("a","version extra",item.labId+" "+item.title);
        link.href=item.routes[primary(item,"original")];
        link.title="この教材の発展実験";
        variants.append(link);
      }
      if (dialog.open) dialog.close();
    }
    function showChoices() {
      const priority = new Set([...ids("physics.favorites"), ...ids("physics.recent")]);
      const ordered = [
        ...[...priority].map((id) => byId.get(id)).filter(Boolean),
        ...items.filter((it) => !priority.has(it.id)),
      ];
      const found = search(ordered, input.value);
      choices.replaceChildren();
      if (!found.length) choices.textContent = "該当する教材がありません。";
      for (const item of found) {
        const a = node("a", "");
        const selected =
          version === "3d" && item.routes["3d"] ? "3d" : primary(item, version === "original" ? "original" : "re");
        a.href = item.routes[selected];
        if (item.id === active.id) a.setAttribute("aria-current", "page");
        const subject = node("small", "", item.labId || item.subject);
        a.append(subject, document.createTextNode(item.title + (selected === "3d" ? "（3D）" : "")));
        choices.append(a);
      }
      choices.scrollTop = 0;
    }
    jump.onclick = () => {
      share.textContent = "教材のリンクをコピー";
      input.value = "";
      showChoices();
      dialog.showModal();
      input.focus();
    };
    close.onclick = () => dialog.close();
    dialog.onclose = () => jump.focus({ preventScroll: true });
    dialog.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter" && !e.isComposing && e.target === input) choices.querySelector("a")?.click();
    });
    input.oninput = showChoices;
    save.onclick = () => {
      toggle(active.id);
      sync();
    };
    refresh();
    if (!prior) {
      const observe = document.createElement("script");
      observe.src = new URL("assets/observation.js",base).href;
      observe.onload = () => window.PhysicsObservation?.install(root);
      document.head.append(observe);
    }
    if (is3D) window.addEventListener("hashchange", refresh);
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) refresh();
    });
  }
  function connect() {
    const prior = document.querySelector(".lesson-menu");
    const reuse = local && !!document.documentElement.dataset.electro;
    const home = document.querySelector(".sim-shell-back, [data-catalog-back]");
    if (!home || home.dataset.connected || (reuse ? !prior?.shadowRoot : prior)) return;
    home.dataset.connected = "true";
    const address = new URL(localURL("./"));
    const last = get("physics.return", true);
    if (typeof last === "string") address.hash = "back=1&" + last.replace(/^#/, "");
    home.href = address.href;
    load()
      .then((items) => installMenu(items, home, prior))
      .catch((error) => console.warn("教材選択を読み込めませんでした", error));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", connect, { once: true });
  else connect();
  if (document.readyState !== "complete")
    window.addEventListener(
      "load",
      () => {
        connect();
      },
      { once: true },
    );
  window.PhysicsCatalog = { load, normalize, localURL, unitRank, experimentNumber, get, set, ids, toggle, record, search, versions, primary, base };
})();
