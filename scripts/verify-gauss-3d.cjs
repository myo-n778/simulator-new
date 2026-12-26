// Run with the same root URL, browser flags and results directory as verify-lessons.
"use strict";
const {base,label,launch,dump,versions}=require("./lesson-checks.cjs");
const assert=require("node:assert/strict");
const offline=base.startsWith("file:");
const home=new URL(base), route=new URL(versions.find(v=>v.key==="gauss-law-3d").route,home);
if(offline)route.pathname+="index.html";
const issues=[],data={base,states:[],sizes:[]};
function watch(p){
  p.on("pageerror",e=>issues.push(e.message));
  p.on("console",m=>{if(["error","warning"].includes(m.type()))issues.push(m.location().url+" "+m.text().slice(0,160));});
  p.on("response",r=>{if(r.status()>=400)issues.push(r.status()+" "+r.url());});
  p.on("requestfailed",r=>issues.push(r.failure().errorText+" "+r.url()));
  p.on("request",r=>{if(new URL(r.url()).origin!==home.origin)issues.push("Unexpected resource "+r.url());});
}
const number=t=>Number(t.replace("−","-").split(" ")[0]);
const close=(x,y)=>assert(Math.abs(x-y)<=Math.max(1e-8,Math.abs(y)*.0051),x+" not near "+y);
const ready=async p=>{await p.locator(".observe-open").waitFor({state:"attached"});};
const drawn=p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
const image=async p=>{
  await drawn(p);
  return p.locator("#world").evaluate(n=>{
    const c=document.createElement("canvas");c.width=324;c.height=205;
    const x=c.getContext("2d");x.drawImage(n,0,0,c.width,c.height);
    const pixels=new Uint32Array(x.getImageData(0,0,c.width,c.height).data.buffer);
    if(new Set(pixels).size<64)throw Error("empty canvas");
    return pixels.reduce((h,v)=>Math.imul(h^v,16777619),2166136261);
  });
};
async function experiment(p){
  const el=q=>p.locator(q), hit=q=>el(q).click(), range=(k,v)=>el("#"+k).fill(String(v));
  const shape=q=>hit('[data-shape="'+q+'"]'), face=q=>hit('[data-face="'+q+'"]');
  const read=async()=>(await el("#metrics strong").allTextContents()).map(number);
  const flux=async q=>number(await el('[data-face="'+q+'"] b').textContent());
  const selected=async(q,value)=>assert.equal(await el(q).getAttribute("aria-pressed"),String(value),q);
  await p.goto(route.href,{waitUntil:"load"});await ready(p);
  assert.match(await p.title(),/ガウスの法則 3D/);assert.equal(await el("h1").textContent(),"ガウスの法則 3D");
  assert.equal(await el("#play,#time,#step").count(),0);
  const first=await image(p);
  for(const [model,F,Q,ratio] of [["point",674,3,4],["line",270,1.5,2],["sheet",169,.6,1]]){
    await hit("#reset");await shape(model);const original=await image(p);
    const [E,q,total]=await read();close(E,F);close(q,Q);close(total,Q*1e-9/8.8541878128e-12);
    await hit("#double");const after=await read();close(after[0],F/ratio);close(after[2],total);
    assert.notEqual(await image(p),original);await hit("#double");assert.deepEqual(await read(),[E,q,total]);
    if(model!=="point") {
      await hit("#outside");assert.notEqual(original,await image(p));assert.deepEqual(await read(),[E,q,total]);
      await hit("#outside");assert.equal(await image(p),original);
      close(await flux("side"),model==="line"?total:0);
      for(const k of ["top","bottom"])close(await flux(k),model==="line"?0:Q*1e-9/8.8541878128e-12/2);
      await face(model==="line"?"top":"side");
      assert.match(await el("#explain").textContent(),/90°/);
      assert.match(await el("#reading").textContent(),/電束も 0/);
      await face(model==="line"?"side":"bottom");
      await range(model==="line"?"length":"area",model==="line"?100:40);
      const changed=await read();close(changed[0],E);close(changed[1],2*q);close(changed[2],2*total);
      await range(model==="line"?"length":"area",model==="line"?50:20);
    } else await face("sphere");
    assert.match(await el("#explain").textContent(),/ 0°/);
    const positive=await image(p);
    await hit("#flip");assert.match(await el("#explain").textContent(),/180°/);
    assert.notEqual(positive,await image(p));assert.deepEqual(await read(),[E,-q,-total]);
    await hit("#follow");await selected("#follow",true);
    assert.match(await el("#reading").textContent(),/外側.*交点.*内側/);
    const marks=[];
    for(const [id,value] of [["startOfRay","外側"],["atHit","交点"],["endOfRay","内側"]]) {
      await hit("#"+id);assert.equal(await el("#where").textContent(),value);
      marks.push(await image(p));
    }
    assert.equal(new Set(marks).size,3);
    await hit("#flip");assert.equal(await el("#position").inputValue(),"0");
    assert.equal(await el("#where").textContent(),"内側");
    await hit("#next");await hit("#follow");await face("all");
    for(const key of ["surface","hits","lines","normal"]){
      const a=await image(p);await hit("#"+key);assert.notEqual(a,await image(p),key);await hit("#"+key);
    }
    await range("density",0);
    assert.deepEqual(await read(),[0,0,0]);assert(await el("#follow").isDisabled());
    assert(await el("#keyLines").isHidden());assert.notEqual(await image(p),original);
    data.states.push({model,E,q,total,after,positions:marks.length});
  }
  await hit("#reset");assert.equal(await image(p),first);
  const views=new Set();
  for(const value of ["front","above","below","oblique"]){
    await hit('[data-camera="'+value+'"]');views.add(await image(p));
  }
  assert.equal(views.size,4);
  const box=await el("#world").boundingBox();
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await p.mouse.down();await p.mouse.move(box.x+box.width*.68,box.y+box.height*.63,{steps:9});await p.mouse.up();
  const dragged=await image(p);assert.notEqual(dragged,first);
  await el("#world").press("ArrowUp");assert.notEqual(await image(p),dragged);
  await el("#world").press("Home");assert.equal(await image(p),first);
  await hit("#orbit");await p.waitForTimeout(240);
  assert.notEqual(await image(p),first);await hit("#orbit");await selected("#orbit",false);
  await hit("#larger");assert.equal(await el("#fit").textContent(),"120%");
  await hit("#pan");const old=await image(p);await el("#world").press("ArrowLeft");
  assert.notEqual(old,await image(p));await hit("#fit");await selected("#pan",false);
  await hit("#expand");assert(await el("body.wide").count());await p.keyboard.press("Escape");
  assert.equal(await el("body.wide").count(),0);
  await hit("#reset");
  // Pick an actual rendered white intersection, not a simulated state update.
  const target=await el("#world").evaluate(c=>{
    const {width:w,height:h}=c, pixels=c.getContext("2d").getImageData(0,0,w,h).data;
    for(let y=Math.floor(h*.18);y<h*.82;y++)for(let x=Math.floor(w*.54);x<w*.81;x++){
      const i=4*(x+y*w);
      if(pixels[i]>=240&&pixels[i+1]>=249&&pixels[i+2]>=249)
        return {x:x*c.clientWidth/w,y:y*c.clientHeight/h};
    }
  });
  assert(target);await el("#world").click({position:target});await selected("#follow",true);
  await hit("#reset");await hit(".observe-open");await hit(".observe-popup .confirm");await p.keyboard.press("Escape");
  await shape("line");await hit(".observe-open");
  const cols=await el(".observe-pair figcaption").allTextContents();
  assert.equal(cols.length,2);assert.match(cols[0],/674 N\/C/);assert.match(cols[1],/270 N\/C/);
  await p.keyboard.press("Escape");data.camera={preset:views.size,drag:true,intersection:true,compare:true};
}

async function layout(p) {
  await p.goto(route.href);await ready(p);
  for (const [width,height] of [[1440,900],[1280,720],[1024,768],[820,1180],[768,1024],[390,844],[360,800],[320,670],[852,393]]) {
    await p.setViewportSize({width,height});await drawn(p);
    const tests=[];
    for(const shape of ["point","line","sheet"]){
      await p.locator("#reset").click();
      await p.locator('[data-shape="'+shape+'"]').click();
      await p.locator("#r").fill("10");await p.locator("#density").fill("-6");
      await p.locator("#follow").click();await drawn(p);
      const sizes=await p.evaluate(()=>{
        const from=n=>n.getBoundingClientRect();
        const fields=[...document.querySelectorAll("#controls input[type=range]")].map(from).filter(r=>r.width>0);
        const labels=[...document.querySelectorAll("button,.field,output,#metrics>div,h1")].filter(n=>n.offsetWidth>0&&n.scrollWidth>n.clientWidth+2);
        return {dx:document.documentElement.scrollWidth-innerWidth,min:Math.min(...fields.map(n=>n.height)),
          labels:labels.map(n=>n.id||n.className||n.textContent.slice(0,12))};
      });
      assert(sizes.dx<=1 && sizes.min>=35.5 && !sizes.labels.length,width+"/"+shape+" "+JSON.stringify(sizes));
      await p.locator("#atHit").click();await p.locator("#endOfRay").click();
      if(width<=760 && height>=670) {
        const rect=await p.locator("#world").boundingBox();
        assert(rect.y>=-1&&rect.y+rect.height<=height,"Canvas out of view on "+width);
      }
      tests.push(shape);
    }
    data.sizes.push([width,height,tests]);
  }
}
async function navigation(p) {
  await p.setViewportSize({width:1350,height:820});
  if(offline){
    await p.goto(route.href);await ready(p);
    await p.locator(".original").click();await ready(p);assert.equal(await p.locator("html").getAttribute("data-electro"),"gauss-law");
    await p.locator(".sim-shell-back").click();await p.locator('[href="simulators/gauss-law-3d/index.html"]').click();await ready(p);
    assert.equal(p.url(),route.href);data.nav="offline";return;
  }
  await p.goto(new URL("#q=ガウス&version=3d",home).href);
  const card=p.locator('[data-simulator-id="gauss-law"]');
  await card.waitFor();
  assert.deepEqual((await p.locator(".sim-card").evaluateAll(nodes=>nodes.map(n=>n.dataset.simulatorId))).sort(),["exp-e09","exp-e10","gauss-law"]);
  await card.locator(".lesson").click();await ready(p);
  assert.equal(p.url(),route.href);
  await p.locator(".original").click();await ready(p);
  await p.getByRole("link",{name:"3D版",exact:true}).click();await ready(p);
  assert.equal(p.url(),route.href);
  await p.locator(".lesson-menu .jump").click();
  assert.equal(await p.locator(".variants [aria-current=page]").textContent(),"3D版");
  await p.keyboard.press("Escape");await p.locator("[data-catalog-back]").click();
  await card.waitFor();assert.equal(await p.locator("#search").inputValue(),"ガウス");
  await p.goto(new URL("3d/#doppler-effect",home).href);await ready(p);
  assert.equal(await p.locator("link[rel=icon][type='image/svg+xml']").evaluate(n=>n.href),new URL("assets/favicon.svg",home).href);
  await p.locator("#topic").selectOption("gauss-law");
  await p.waitForURL(route.href);await ready(p);
  assert.equal(await p.evaluate(()=>localStorage.getItem("physics.last.gauss-law")),"3d");data.nav="both versions and 3D selector";
}
(async()=>{
  const browser=await launch();
  try{
    const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
    p.setDefaultTimeout(6500);p.setDefaultNavigationTimeout(24000);watch(p);
    await experiment(p);await layout(p);await navigation(p);
    assert.deepEqual(issues,[]);
    data.success=true;console.log("Gauss 3D",data.states.length,"models",data.sizes.length,"sizes",data.nav);
  }finally{
    dump(label+"-gauss-3d",{...data,issues});
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
