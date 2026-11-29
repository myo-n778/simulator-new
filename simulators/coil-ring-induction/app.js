(() => {
  "use strict";
  const P=window.RingPhysics,F=window.RingField,R=window.RingRender,$=id=>document.getElementById(id);
  const world=$("world"),scene=R.makeScene(world);
  let s=P.create(),playing=false,speed=1,last=0,debt=0,frame=0,gesture=null;
  const axes=["x","y","z"],options={};
  const controls=[
    ["coil","コイルの磁場",true],["ring","誘導磁場",true],["sum","合成磁場",false],
    ["current","電流の向き",true],["arrows","磁力線の矢印",true],["axes","座標軸",true],
    ["xy","xy 平面",false],["xz","xz 平面",true],["yz","yz 平面",false],
    ["multi","複数の方位面",false],["flux","リングの磁束",true]
  ];
  const coords=axes.map((axis,i)=>{
    const lab=document.createElement("label"),input=document.createElement("input"),out=document.createElement("output");
    input.type="range";input.id="pos-"+axis;input.min=-2;input.max=2;input.step=.01;lab.htmlFor=input.id;
    lab.append(axis+" 座標",out);$("coords").append(lab,input);
    input.oninput=()=>{const p=[...s.goal];p[i]=Number(input.value);s.queue=[];P.move(s,p);draw();};
    return {input,out};
  });
  for(const [k,caption,checked] of controls){
    const lab=document.createElement("label"),input=document.createElement("input");lab.className="check";input.type="checkbox";input.id="show-"+k;
    input.checked=options[k]=checked;input.onchange=()=>{options[k]=input.checked;draw();};lab.append(input,caption);$("toggles").append(lab);
  }
  P.presets.forEach((text,i)=>$("preset").add(new Option((i+1)+". "+text,String(i))));
  const labels=["コイル電流 I₁","外部磁束 Φ₁","変化率 dΦ₁/dt","誘導起電力 V","誘導電流 I₂"];
  const meters=labels.map(text=>{const row=document.createElement("div"),label=document.createElement("span"),val=document.createElement("b");label.textContent=text;row.append(label,val);$("meters").append(row);return val;});
  const fmt=(v,n=3)=>Math.abs(v)<.5*10**(-n)?(0).toFixed(n):v.toFixed(n);
  function draw(){
    const view=scene.cam.view;options.projection=$("projection").checked;$("projection").disabled=view==="3d";
    let inPlane=scene.draw(s,options);R.graph($("graph"),s);
    const viewText={xy:"＋z側から · 右が＋x、上が＋y",xz:"＋y側から · 右が＋x、上が−z",yz:"＋x側から · 右が−z、上が＋y"};
    $("viewNote").textContent=view==="3d"?($("drag").checked?"リングをつかんで移動":"ドラッグで視点を回転"):(options.projection?"全体の投影 · ":"原点を通る断面 · ")+viewText[view]+(!inPlane?" · リングは断面外":"");
    for(const b of $("views").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.view===view));
    $("sumLegend").hidden=!options.sum;$("play").textContent=playing?"一時停止":"再生";$("clock").textContent=fmt(s.time,2)+" s";
    $("setVal").textContent=fmt(s.set,1);$("rampVal").textContent=fmt(s.rampTime,1)+" s";
    coords.forEach(({input,out},i)=>{input.value=s.goal[i];out.textContent=fmt(s.pos[i],2)+(Math.abs(s.goal[i]-s.pos[i])>.014?" → "+fmt(s.goal[i],2):"");});
    const fluxChanging=Math.abs(s.rate)>1e-6,active=Math.abs(s.i2)>.0002;
    $("status").textContent=s.ramp&&s.ramp.start!==s.ramp.end?(s.ramp.end>s.ramp.start?"コイル電流が増加中":"コイル電流が減少中"):s.i1?"コイル電流は一定":"コイル電流はゼロ";
    $("induction").textContent=fluxChanging?(s.rate>0?"磁束が増加":"磁束が減少")+" · 起電力は"+(s.emf>0?"正":"負"):active?"磁束は一定 · 誘導電流が減衰中":"磁束は一定 · 誘導磁場は表示なし";
    if(active)$("induction").textContent+=" · リング中心の誘導磁場は"+(s.i2>0?"＋":"−")+"y向き";
    if(!playing&&Math.hypot(...s.goal.map((v,i)=>v-s.pos[i]))>.015)$("induction").textContent+=" · 再生すると移動";
    $("contact").textContent=s.contact?"導線の接触を避けて停止しました。y方向へ離してから移動してください。":"";
    [s.i1,s.flux,s.rate,s.emf,s.i2].forEach((val,i)=>meters[i].textContent=fmt(val));
  }
  function animate(now){
    if(!playing)return;debt+=Math.min(.12,(now-last)/1000)*speed;last=now;
    while(debt>=P.dt){P.tick(s);debt-=P.dt;}
    draw();frame=requestAnimationFrame(animate);
  }
  function pause(){playing=false;cancelAnimationFrame(frame);debt=0;}
  function play(){if(!playing){playing=true;last=performance.now();frame=requestAnimationFrame(animate);}draw();}
  $("play").onclick=()=>{if(playing){pause();draw();}else play();};
  $("step").onclick=()=>{pause();P.tick(s);draw();};
  $("speed").onchange=()=>{speed=Number($("speed").value);};
  $("on").onclick=()=>{P.drive(s,true);play();};$("off").onclick=()=>{P.drive(s,false);play();};
  $("set").oninput=()=>{s.set=Number($("set").value);if(s.on)P.drive(s,true);draw();};
  $("ramp").oninput=()=>{s.rampTime=Number($("ramp").value);if(s.ramp)P.drive(s,s.on);draw();};
  $("run").onclick=()=>{pause();s=P.preset(Number($("preset").value),s);play();};
  $("halt").onclick=()=>{s.queue=[];P.halt(s);draw();};
  $("reset").onclick=()=>{pause();s=P.create();$("set").value=s.set;$("ramp").value=s.rampTime;draw();};
  $("projection").onchange=draw;$("drag").onchange=draw;
  for(const b of $("views").querySelectorAll("button"))b.onclick=()=>{scene.cam.view=b.dataset.view;draw();};
  $("homeView").onclick=()=>{scene.reset();draw();};
  function zoom(n){scene.cam.zoom=Math.max(.42,Math.min(3.5,scene.cam.zoom*n));draw();}
  $("out").onclick=()=>zoom(1/1.2);$("in").onclick=()=>zoom(1.2);
  world.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.1));};
  world.onkeydown=e=>{
    if(scene.cam.view!=="3d")return;const d={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];
    if(d){e.preventDefault();scene.cam.yaw+=d[0];scene.cam.pitch=Math.max(-1.55,Math.min(1.55,scene.cam.pitch+d[1]));draw();}
  };
  world.onpointerdown=e=>{
    if(gesture)return;const v=scene.screen(),rect=world.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    if(!v)return;
    const normal=scene.cam.view==="xy"?s.pos[2]:scene.cam.view==="yz"?s.pos[0]:s.pos[1];
    const visible=scene.cam.view==="3d"||options.projection||(scene.cam.view==="xz"?Math.abs(normal)<1e-5:Math.abs(normal)<=F.radius);
    const move=$("drag").checked&&visible&&Math.hypot(x-v.ring[0],y-v.ring[1])<F.radius*v.scale+16;
    if(!move&&scene.cam.view!=="3d")return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,start:[...s.pos],yaw:scene.cam.yaw,pitch:scene.cam.pitch,move,basis:v};
    world.setPointerCapture(e.pointerId);
  };
  world.onpointermove=e=>{
    if(!gesture||gesture.id!==e.pointerId)return;const g=gesture,dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(g.move){const v=g.basis;s.queue=[];P.move(s,g.start.map((a,i)=>a+(dx*v.right[i]-dy*v.up[i])/v.scale));if(!playing)play();}
    else{scene.cam.yaw=g.yaw-dx*.009;scene.cam.pitch=Math.max(-1.55,Math.min(1.55,g.pitch+dy*.009));}
    draw();
  };
  world.onlostpointercapture=()=>{gesture=null;};
  const main=document.querySelector("main");
  function fullLabel(){const active=document.fullscreenElement||main.classList.contains("expanded");$("full").textContent=active?"全画面を終了":"全画面";}
  $("full").onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else if(main.classList.contains("expanded"))main.classList.remove("expanded");
    else{try{await main.requestFullscreen();}catch{main.classList.add("expanded");}}fullLabel();draw();};
  document.addEventListener("fullscreenchange",fullLabel);document.addEventListener("keydown",e=>{if(e.key==="Escape"){main.classList.remove("expanded");fullLabel();}});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){pause();draw();}});
  new ResizeObserver(draw).observe(world);new ResizeObserver(draw).observe($("graph"));draw();
})();
