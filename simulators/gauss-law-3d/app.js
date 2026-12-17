(() => {
  "use strict";
  const G=window.GaussSpace, $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
  const world=$("world"), stage=$("stage"), clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const faces={sphere:"球面",side:"側面",top:"上面",bottom:"下面"};
  const modes={
    point:{title:"点電荷と球面", distance:"球の半径 r",label:"電荷 Q", unit:"nC",
      law:"4πr² Eₙ = Q / ε₀",relation:"半径を2倍にすると球の表面積は4倍、電場の強さは1/4になります。"},
    line:{title:"線電荷と円筒", distance:"円筒の半径 r",label:"線電荷密度 λ", unit:"nC/m",
      law:"2πrℓ Eₙ = λℓ / ε₀",relation:"半径を2倍にすると側面積は2倍、電場の強さは1/2になります。長さ ℓ を変えても同じ半径での電場は変わりません。"},
    sheet:{title:"面電荷と円筒", distance:"面から底面までの距離 r",label:"面電荷密度 σ",unit:"nC/m²",
      law:"2S Eₙ = σS / ε₀",relation:"面電荷からの距離を2倍にしても底面積と電場の強さは変わりません。上面と下面はそれぞれ電束の半分を受け持ちます。"}
  };
  const cameras={oblique:[.61,.465],front:[0,0],above:[0,Math.PI/2],below:[0,-Math.PI/2]};
  const initialView=()=>({yaw:cameras.oblique[0],pitch:cameras.oblique[1],camera:"oblique",
    zoom:1,dx:0,dy:0,pan:false,orbit:false,index:0,position:50,part:"all",surface:true,lines:true,hits:true,normal:false,outside:false,follow:false});
  let scene=G.build(G.initial()),view=initialView(),locations=[],raf=0,last=0;
  const printed=(v,signed=false)=> (v<0?"−":v>0&&signed?"+":"")+Number(Math.abs(v).toPrecision(3)).toString();
  const text=(k,v)=>{$(k).textContent=v;};
  const pressed=(node,yes)=>node.setAttribute("aria-pressed",String(!!yes));
  function display(){
    locations=window.GaussDrawing.draw(world,scene,view);
  }
  function queue() {
    if(raf)return;
    raf=requestAnimationFrame(t=>{
      raf=0;
      if(view.orbit){
        if(last)view.yaw+=Math.min(60,t-last)*.00032;
        last=t; queue();
      }
      display();
    });
  }
  function cameraState() {
    for(const b of all("[data-camera]"))pressed(b,b.dataset.camera===view.camera);
    pressed($("pan"),view.pan);
    pressed($("orbit"),view.orbit);
    $("orbit").querySelector("span").textContent=view.orbit?"回転停止":"自動回転";
    text("fit",Math.round(view.zoom*100)+"%");
    $("fit").title="全体が入る倍率に戻す";
    $("smaller").disabled=view.zoom<=.6;$("larger").disabled=view.zoom>=3;
    world.classList.toggle("move",view.pan);
    text("use",view.pan?"ドラッグで移動・もう一度押して回転へ":
      view.follow?"黄色い輪は、線上の観察位置です":!view.lines||!view.hits||!scene.sign?"ドラッグ・矢印キーで回転":"ドラッグで回転・交点を押して選択");
    queue();
  }
  function stop(){view.orbit=false;last=0;}
  function fit(){view.zoom=1;view.dx=view.dy=0;view.pan=false;}
  function camera(name) {
    stop();fit();[view.yaw,view.pitch]=cameras[name];view.camera=name;cameraState();
  }
  function aim() {
    const t=view.part==="all"?scene.parts[0].id:view.part;
    const candidates=scene.rays.filter(r=>r.face===t);
    const cam=G.camera(view.yaw,view.pitch);
    let best=-Infinity;
    view.index=0;
    candidates.forEach((r,i)=>{
      const [x,y,z]=cam.project(r.p);
      const score=.6*x+.36*y+.33*z;
      if(score>best){view.index=i;best=score;}
    });
  }
  function explain() {
    const {s,m,sign,parts}=scene, mode=modes[s.shape];
    const through={point:"球面全体",line:"円筒の側面だけ",sheet:"上面と下面だけ"}[s.shape];
    const reason={point:"電気力線はどこでも球面に垂直です。",line:"上面と下面では電場が面に沿うので、両面の電束は 0 です。",
      sheet:"側面では電場が面に沿うので、側面の電束は 0 です。"}[s.shape];
    const p=G.probe(scene,view.part,view.index), name=faces[p.part.id];
    const inspect=view.part!=="all"||view.follow||view.normal;
    const dir=sign>0?"外向き":"内向き";
    let status="電気力線は"+through+"を"+dir+"に貫きます。";
    let detail=reason;
    if(!sign) {
      status="電荷がないため、電場も電束も 0 です。";
      detail="電荷を正か負にすると、電気力線の向きと交点を確認できます。";
    } else if(!view.lines) {
      detail="電気力線の表示をオフにしています。電場の値は変わりません。";
    } else if(inspect) {
      if(!p.part.transverse) {
        status=name+"では、電場は面に沿います。垂直成分が 0 なので電束も 0 です。";
        detail="印の位置では電場と外向き法線が直角（90°）です。電場はあっても、この面を貫きません。";
      } else {
        status=name+"を"+dir+"に貫きます。電束は"+(sign>0?"正":"負")+"です。";
        detail=name+"で電場と外向き法線のなす角は "+(sign>0?"0°（同じ向き）":"180°（逆向き）")+"です。";
        if(s.shape==="sheet") detail+=" この面の電束は全体の半分です。";
      }
    }
    text("surfaceTitle",view.part==="all"||s.shape==="point"?mode.title:(s.shape==="line"?"線電荷":"面電荷")+"・"+name);
    if(view.outside&&view.lines&&sign&&!inspect)detail="外側の線には白い交点がありません。表示する線を増やしても電束は変わりません。";
    text("reading",status);text("explain",detail);
    text("formula",mode.law+"　（"+through+"で積分）");
    text("effect",mode.relation+" 電荷の分布を変えずに距離 r だけを変えると、電束の合計は一定です。");
    text("fieldName",({point:"球面",line:"側面",sheet:"底面"})[s.shape]+"での電場の強さ");
    text("electric",printed(m.E)+" N/C");text("inside",printed(m.enclosed*1e9,true)+" nC");
    text("flux",printed(m.flux,true)+" N·m²/C");
    for(const b of all("[data-face]")) {
      const id=b.dataset.face, part=parts.find(a=>a.id===id);
      b.hidden=id!=="all"&&!part;
      pressed(b,id===view.part);
      if(!b.hidden)b.querySelector("b").textContent=printed(part?part.flux:m.flux,true);
    }
    $("tracking").hidden=$("next").hidden=!view.follow;
    if(view.follow) {
      const start=sign>0?"内側":"外側",end=sign>0?"外側":"内側";
      text("startOfRay",start);text("endOfRay",end);
      const pos=view.position, word=pos===50?"交点":pos<50?start:end;
      text("where",word);
      text("reading","電気力線の向き　"+start+" → "+name+"の交点 → "+end+"　（黄の輪が観察位置）");
      $("position").value=pos;
      $("position").style.setProperty("--filled",pos+"%");
      $("position").setAttribute("aria-valuetext",word);
    }
    $("next").disabled=p.count<2;
    $("follow").disabled=!sign||!view.lines;
    text("follow",view.follow?"全ての線に戻す":p.part.transverse?"1本を追う":s.shape==="line"?"側面の1本を追う":"底面の1本を追う");pressed($("follow"),view.follow);
    $("hits").disabled=!view.lines||!sign;
    $("normal").disabled=!view.lines||!sign;
    $("outsideRow").hidden=s.shape==="point";
    $("outside").disabled=!view.lines||!sign||view.follow;
    $("keyNormal").hidden=!(view.normal&&sign&&view.lines);
    $("keyHits").hidden=!(view.hits&&view.lines&&sign&&p.part.transverse);
    $("keyLines").hidden=!(view.lines&&sign);
    $("keySurface").hidden=!view.surface;
    world.setAttribute("aria-label",mode.title+"の立体図。"+status+" ドラッグまたは矢印キーで回転。");
  }
  function refresh(){
    const {s}=scene, mode=modes[s.shape];
    for(const b of all("[data-shape]"))pressed(b,b.dataset.shape===s.shape);
    $("lengthRow").hidden=s.shape!=="line";$("areaRow").hidden=s.shape!=="sheet";
    text("chargeLabel",mode.label);text("distanceLabel",mode.distance);
    text("distance",s.r+" cm");text("value",printed(s.density,true)+" "+mode.unit);
    text("heightValue",s.length+" cm");text("areaValue",(s.area/100).toFixed(2)+" m²");
    for(const k of Object.keys(G.limits)){
      const n=$(k);
      n.value=String(s[k]);
      n.style.setProperty("--filled",100*(s[k]-Number(n.min))/(Number(n.max)-Number(n.min))+"%");
      n.setAttribute("aria-valuetext",n.parentElement.querySelector("output").textContent);
    }
    for(const k of ["surface","lines","hits","normal","outside"])$(k).checked=view[k];
    text("double",s.r<=30?"距離を2倍に":s.r%2?"20 cm に戻す":"距離を半分に");
    text("flip",s.density?"正負を反転":"正の電荷に");
    explain();cameraState();
  }
  function update(values){
    const changed=values.shape&&values.shape!==scene.s.shape;
    if(values.density&&Math.sign(values.density)!==scene.sign)view.position=100-view.position;
    scene=G.build({...scene.s,...values});
    if(changed){
      stop();fit();
      view.part="all";view.index=0;view.follow=false;view.normal=false;view.outside=false;
    }
    if(!scene.sign) {view.follow=false;view.normal=false;view.outside=false;}
    refresh();
  }
  function inspect(face,index=null,track=false){
    view.part=face;
    view.follow=track;
    view.lines=true;view.hits=true;view.surface=true;
    view.normal=face!=="all"&&!!scene.sign&&!track;
    view.position=50;
    if(index===null)aim();else view.index=index;
    refresh();
  }
  all("[data-shape]").forEach(b=>b.onclick=()=>update({shape:b.dataset.shape}));
  all("[data-face]").forEach(b=>b.onclick=()=>inspect(b.dataset.face));
  all("[data-camera]").forEach(b=>b.onclick=()=>camera(b.dataset.camera));
  for(const k of Object.keys(G.limits))$(k).oninput=()=>update({[k]:$(k).valueAsNumber});
  for(const k of ["surface","lines","hits","normal","outside"])$(k).onchange=()=>{
    view[k]=$(k).checked;
    if(!view.lines){view.normal=false;view.follow=false;view.outside=false;}
    if(k==="outside"&&view.outside) {view.part="all";view.surface=true;view.normal=false;view.hits=true;}
    if(k==="normal"&&view.normal&&!view.follow)aim();
    refresh();
  };
  $("flip").onclick=()=>update({density:-scene.s.density||3});
  $("double").onclick=()=>{const r=scene.s.r;update({r:r<=30?r*2:r%2?20:r/2});};
  $("follow").onclick=()=>{
    if(view.follow){inspect("all");return;}
    const first=scene.s.shape==="sheet"&&view.pitch<0?"bottom":scene.parts[0].id;
    const selected=scene.parts.find(a=>a.id===view.part&&a.transverse);
    inspect(selected?selected.id:first,selected?view.index:null,true);
  };
  $("next").onclick=()=>{view.index++;refresh();};
  function moveMarker(pos){view.position=pos;explain();queue();}
  $("position").oninput=()=>moveMarker($("position").valueAsNumber);
  $("startOfRay").onclick=()=>moveMarker(0);
  $("atHit").onclick=()=>moveMarker(50);
  $("endOfRay").onclick=()=>moveMarker(100);
  $("reset").onclick=()=>{stop();view=initialView();scene=G.build(G.initial());refresh();};
  $("orbit").onclick=()=>{
    view.orbit=!view.orbit;view.camera=null;last=0;
    if(view.orbit&&Math.abs(view.pitch)===Math.PI/2)view.pitch=Math.sign(view.pitch)*1.1;
    cameraState();
  };
  $("pan").onclick=()=>{view.pan=!view.pan;cameraState();};
  $("fit").onclick=()=>{fit();cameraState();};
  function shift(dx,dy) {
    view.dx=clamp(view.dx+dx/world.clientWidth,-.38,.38);
    view.dy=clamp(view.dy+dy/world.clientHeight,-.38,.38);
  }
  function scaleAt(factor,x=0,y=0){
    const old=view.zoom;
    view.zoom=clamp(old*factor,.6,3);
    shift((view.dx*world.clientWidth-x)*(view.zoom/old-1),(view.dy*world.clientHeight-y)*(view.zoom/old-1));
    cameraState();
  }
  function rotate(dx,dy){
    stop();view.camera=null;view.yaw+=dx;
    view.pitch=clamp(view.pitch+dy,-Math.PI/2,Math.PI/2);cameraState();
  }
  $("larger").onclick=()=>scaleAt(1.2);
  $("smaller").onclick=()=>scaleAt(1/1.2);
  world.addEventListener("wheel",e=>{
    e.preventDefault();
    const box=world.getBoundingClientRect();
    scaleAt(Math.exp(clamp(-.0017*e.deltaY,-.25,.25)),e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2);
  },{passive:false});
  world.addEventListener("keydown",e=>{
    const dir=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]})[e.key];
    if(dir){
      if(view.pan||e.shiftKey) {shift(18*dir[0],-18*dir[1]);cameraState();}
      else rotate(.14*dir[0],.14*dir[1]);
    }else if(e.key==="+"||e.key==="=")scaleAt(1.2);
    else if(e.key==="-")scaleAt(1/1.2);
    else if(e.key==="Home")camera("oblique");
    else return;
    e.preventDefault();
  });
  const pointers=new Map();
  let possibleTap=false;
  function point(e){
    const r=world.getBoundingClientRect();
    return [e.clientX-r.left,e.clientY-r.top];
  }
  function pair(){
    const [a,b]=pointers.values();
    return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))];
  }
  world.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return;
    world.setPointerCapture(e.pointerId);
    stop();cameraState();
    pointers.set(e.pointerId,point(e));
    possibleTap=pointers.size===1&&!view.pan&&!e.shiftKey;
  };
  world.onpointermove=e=>{
    const last=pointers.get(e.pointerId);
    if(!last)return;
    const p=point(e),dx=p[0]-last[0],dy=p[1]-last[1];
    if(pointers.size===2){
      const [a,b,d]=pair();pointers.set(e.pointerId,p);
      const [x,y,l]=pair();
      shift(x-a,y-b);scaleAt(l/d,x-world.clientWidth/2,y-world.clientHeight/2);
    } else {
      if(possibleTap&&Math.hypot(dx,dy)<4)return;
      possibleTap=false;pointers.set(e.pointerId,p);
      if(view.pan||e.shiftKey) {shift(dx,dy);cameraState();}
      else rotate(-dx*.008,dy*.008);
    }
  };
  world.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(possibleTap&&view.lines&&view.hits){
      const [x,y]=point(e);
      const hit=locations.map(h=>({...h,d:Math.hypot(x-h.x,y-h.y)}))
        .filter(h=>h.d<(e.pointerType==="touch"?24:14))
        .sort((a,b)=>Math.abs(a.d-b.d)<1?b.depth-a.depth:a.d-b.d)[0];
      if(hit)inspect(hit.ray.face,scene.rays.filter(r=>r.face===hit.ray.face).indexOf(hit.ray),true);
    }
    possibleTap=false;
  };
  world.onpointercancel=world.onlostpointercapture=e=>{pointers.delete(e.pointerId);possibleTap=false;};
  document.addEventListener("visibilitychange",()=>{last=0;});
  document.addEventListener("click",e=>{
    if(e.composedPath().some(n=>n.classList?.contains("observe-open"))){stop();cameraState();display();}
  },true);
  function expand(value){
    document.body.classList.toggle("wide",value);
    $("expand").setAttribute("aria-label",value?"図を元に戻す":"図を拡大");
    $("expand").title=$("expand").getAttribute("aria-label");
    $("expand").querySelector("path").setAttribute("d",value?
      "M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5":"M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5");
    for(const node of document.querySelectorAll(".masthead,aside,.guide,#reading,#metrics"))node.inert=value;
    $("expand").focus({preventScroll:true});queue();
  }
  $("expand").onclick=()=>expand(!document.body.classList.contains("wide"));
  window.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&document.body.classList.contains("wide"))expand(false);
  });
  // A downloaded copy can run without fetch or access to browser storage.
  if(location.protocol==="file:"){
    const host=document.createElement("span");
    host.className="lesson-menu";
    document.querySelector(".bar").append(host);
    const shadow=host.attachShadow({mode:"open"});
    const css=document.createElement("style");
    css.textContent="button{background:white;color:#174b78;border:1px solid #9eb3c6;border-radius:7px;min-height:36px;font:inherit;cursor:pointer}";
    shadow.append(css);
    const loader=document.createElement("script");
    loader.src="../../assets/observation.js";
    loader.onload=()=>window.PhysicsObservation.install(shadow);
    document.head.append(loader);
  }
  new ResizeObserver(queue).observe(world);
  refresh();
})();
