// node scripts/verify-electrostatics.cjs <catalog-root> <run-name>
// SIM_BROWSER=webkit uses WebKit. CHROME_CHANNEL=chrome selects installed Chrome.
"use strict";
const assert=require("node:assert/strict");
const {base,label,launch,courses,dump}=require("./lesson-checks.cjs");
const ids=["coulomb-force","electric-field-lines","gauss-law","electric-potential-work","parallel-plate-capacitor","leaf-electroscope"];
const errors=[],results=[];
const firstNumber=t=>Number(t.replace("−","-").split(" ")[0]);
const approx=(value,expected,tol=.007)=>assert(Math.abs(value-expected)<=Math.max(Math.abs(expected)*tol,1e-9),
  value+" != "+expected);
const URLof=id=>new URL(courses.find(v=>v.id===id).route,base).href;
const localFile=base.startsWith("file:");
function events(p){
  p.on("pageerror",e=>errors.push(e.message));
  p.on("requestfailed",r=>errors.push(r.url()+" "+r.failure().errorText));
  p.on("response",r=>{if(r.status()>=400)errors.push(r.url()+" "+r.status());});
}
async function start(p,id){
  const address=URLof(id)+(localFile?"index.html":"");
  await p.goto(address,{waitUntil:"load"});
  await p.locator(".observe-open").waitFor({state:"attached"});
  await p.locator("#metrics strong").first().waitFor();
  assert.equal(await p.locator(".series a").count(),6);
  assert.equal(await p.locator(".series [aria-current]").count(),1);
  assert.equal(await p.locator(".series [aria-current]").getAttribute("href"),"../"+id+"/index.html");
  assert.equal(await p.locator("h1").textContent(),courses.find(v=>v.id===id).title);
}
async function shot(p){
  return p.locator("#experiment").evaluate(el=>{
    const c=document.createElement("canvas");c.width=316;c.height=180;
    const ctx=c.getContext("2d");ctx.drawImage(el,0,0,316,180);
    return new Uint32Array(ctx.getImageData(0,0,316,180).data.buffer).reduce((a,b)=>Math.imul(a^b,16777619),2166136261);
  });
}
async function experiment(p,id){
  await start(p,id);
  const el=key=>p.locator("#"+key), hit=key=>el(key).click(), set=(key,v)=>el(key).fill(String(v));
  const values=()=>p.locator("#metrics strong").allTextContents();
  const read=async()=>(await values()).map(firstNumber);
  const active=async key=>assert.equal(await el(key).getAttribute("aria-pressed"),"true");
  const drag=async(x,y,u,v)=>{
    const a=await el("experiment").boundingBox();
    const pointer=(x,y)=>p.mouse.move(a.x+a.width*x/800,a.y+a.height*y/456);
    await pointer(x,y);await p.mouse.down();await pointer(u,v);await p.mouse.up();
  };
  const startValues=await values(),startImage=await shot(p);
  if(id===ids[0]){
    const initial=(await read())[0];
    approx(initial,3.595);
    await drag(488,120,576,120);
    assert.equal(await el("r").inputValue(),"40");
    approx((await read())[0],initial/4);await hit("flipB");
    assert.deepEqual((await values()).slice(1,3),["右向き →","← 左向き"]);
    await hit("neutral");approx((await read())[0],0);
    await hit("reset");await hit("flipB");
  }
  if(id===ids[1]){
    await hit("same");approx((await read())[0],0);
    await hit("pair");approx((await read())[1],1348.1);
    const sameE=await values(),before=await shot(p);
    await hit("test--1");
    assert.deepEqual(await values(),sameE);
    assert.notEqual(await shot(p),before);
    await drag(400,225,560,225);assert.equal((await values())[0],"定義なし");
    await hit("single");approx((await read())[0],674.1);
    await set("x",20);approx((await read())[0],168.52);
    await set("a",0);approx((await read())[0],0);
    await hit("same");
    for(const key of ["components","lines"]){
      const hash=await shot(p);await hit(key);assert.notEqual(await shot(p),hash);
    }
  }
  if(id===ids[2]){
    for(const [kind,ratio,at20] of [["point",.25,674.07],["line",.5,269.63],["sheet",1,169.41]]) {
      await hit("reset");await hit("shape-"+kind);
      const prev=await read();
      approx(prev[0],at20);
      await hit("far40");const next=await read();
      approx(next[0],prev[0]*ratio);approx(next[2],prev[2]);approx(next[0],prev[3]);
      await hit("flip");approx((await read())[2],-prev[2]);approx((await read())[0],next[0]);
      if(kind!=="point"){
        await set(kind==="line"?"length":"area",kind==="line"?100:40);
        const larger=await read();approx(larger[0],next[0]);approx(larger[1],-2*prev[1]);
      }
      await hit("neutral");approx((await read())[0],0);
    }
  }
  if(id===ids[3]){
    const first=await read();
    approx(first[3],.274);await hit("path-arc");approx((await read())[3],first[3]);
    await hit("reverse");approx((await read())[3],-first[3]);approx((await read())[0],first[0]);
    await hit("equal");await set("position",50);const mid=await read();
    approx(mid[3],0);await hit("path-line");
    approx((await read())[2],Math.SQRT2*mid[2]);
    await hit("start");await hit("travel");
    await p.waitForFunction(()=>Number(document.querySelector("#position").value)>0);
    await hit("travel");const paused=await el("position").inputValue();await p.waitForTimeout(120);
    assert.equal(await el("position").inputValue(),paused);
    await set("position",98);await hit("travel");
    await p.waitForFunction(()=>document.querySelector("#position").value==="100");
    await drag(145+15*6.85,351,145+29*6.85,351);
    assert.equal(await el("a").inputValue(),"29");
    await drag(145,351-15*6.85,145,351-20*6.85);
    assert.equal(await el("b").inputValue(),"20");
  }
  if(id===ids[4]){
    const orig=await read();
    await hit("join");const connected=await read();
    approx(connected[2],6);approx(connected[1],orig[1]*.5);
    await hit("detach");const isolated=await read();
    approx(isolated[2],12);approx(isolated[1],orig[1]);
    assert(await el("supply").isDisabled());
    await hit("fill");approx((await read())[2],4);
    await hit("empty");approx((await read())[1],0);await active("connected-false");
    await hit("connected-true");await set("supply",9);
    await set("gap",3);const nondefault=await read();
    await hit("connected-false");
    await drag(473,178,536,178);
    assert.equal(await el("gap").inputValue(),"6");
    approx((await read())[1],nondefault[1]);approx((await read())[2],18);
  }
  if(id===ids[5]){
    for(const sign of [1,-1])for(const order of ["finger","rod"]){
      const opposite=sign===1?"負":"正",same=sign===1?"正":"負";
      await hit("rod-"+sign);await hit("order-"+order);
      await active("rod-"+sign);
      await hit("step");assert.deepEqual(await values(),["中性",opposite,same,"開く"]);
      assert((await el("flow").innerText()).includes(sign===1?"箔 → 金属板":"金属板 → 箔"));
      await hit("step");assert.deepEqual(await values(),[opposite+"に帯電",opposite,"中性","閉じる"]);
      assert((await el("flow").innerText()).includes(sign===1?"大地 → 金属板":"金属板 → 大地"));
      await hit("step");
      assert.equal((await values())[0],order==="finger"?opposite+"に帯電":"中性");
      await hit("step");
      if(order==="finger")assert.deepEqual(await values(),[opposite+"に帯電",opposite,opposite,"開く"]);
      else assert.deepEqual(await values(),["中性","中性","中性","閉じる"]);
      await hit("step");await active("rod-"+sign);
    }
    await hit("reset");await drag(94,96,260,96);
    assert.equal(await el("near").inputValue(),"100");
    await hit("ground-true");await hit("ground-false");await hit("away");
    assert.equal((await values())[0],"負に帯電");await hit("ground-true");
    assert.equal((await values())[0],"中性");
    await hit("reset");await hit("approach");await hit("show");
  }
  assert.notEqual(await shot(p),startImage,id+" unchanged");
  await hit("expand");await p.locator("body.enlarged").waitFor();
  await p.keyboard.press("Escape");await p.locator("body.enlarged").waitFor({state:"detached"});
  await hit("reset");
  await p.waitForTimeout(80);
  assert.deepEqual(await values(),startValues);
  assert.equal(await shot(p),startImage,id+" diagram failed to reset");
  assert(!/(NaN|undefined|Infinity|\[object )/.test(await p.locator("body").innerText()));
  return {id,startValues,physics:true,reset:true};
}

async function sizes(p,id) {
  const widths=[];
  for(const [width,height] of [[1440,900],[1280,720],[1024,768],[820,1180],[768,1024],[390,844],[360,800],[320,640]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const size=await p.evaluate(()=>{
      const r=el=>el.getBoundingClientRect();
      const boxes=s=>[...document.querySelectorAll(s)].map(r).filter(x=>x.width>0);
      const diagram=r(document.querySelector("#experiment"));
      const targets=boxes(".panel button,.panel input[type=range]");
      const tooSmall=targets.some(el=>el.height<33||el.width<38);
      const overflow=Math.max(document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll(".panel button,#metrics div")].map(el=>el.scrollWidth-el.clientWidth));
      const offscreen=targets.some(el=>el.x<-1||el.right>innerWidth+1);
      return {width:innerWidth,plot:Math.round(diagram.width),overflow,tooSmall,offscreen};
    });
    assert(size.plot>width*.48 && size.overflow<2&&!size.offscreen&&!size.tooSmall,id+" "+JSON.stringify(size));
    widths.push(size);
  }
  await p.setViewportSize({width:1280,height:720});
  return widths;
}

async function movement(p) {
  const el=k=>p.locator("#"+k);
  await start(p,ids[5]);
  await el("approach").tap();
  const a=await shot(p);
  await p.waitForTimeout(320);
  assert.notEqual(await shot(p),a,"no motion on approach");
  await p.waitForTimeout(1350);
  const b=await shot(p);
  await el("ground-true").tap();
  await p.waitForTimeout(730);
  const c=await shot(p);
  await p.waitForTimeout(1200);
  const d=await shot(p);
  assert.equal(new Set([a,b,c,d]).size,4);
  await el("replay").click();
  await p.waitForTimeout(1000);
  const replay=await shot(p);
  assert.notEqual(d,replay,"electron replay");
  await el("reset").tap();
  await p.waitForTimeout(70);const end=await shot(p);
  await p.waitForTimeout(290);assert.equal(await shot(p),end,"orphaned animation");
  await start(p,ids[4]);await el("fill").tap();
  await p.waitForTimeout(540);
  const during=await shot(p);
  await p.waitForTimeout(1130);
  assert.notEqual(await shot(p),during,"no transfer through leads");
  return {electronMotion:true,repeat:true,touchButtons:true};
}
async function catalog(p){
  await p.goto(base,{waitUntil:"load"});
  await p.locator(".sim-card").first().waitFor();
  await p.locator("#search").fill("静電気実験");
  await p.waitForFunction(()=>document.querySelectorAll(".sim-card").length===6);
  const names=await p.locator(".sim-card").evaluateAll(all=>all.map(e=>e.dataset.simulatorId));
  assert.deepEqual([...names].sort(),[...ids].sort());
  await p.locator('[data-simulator-id="leaf-electroscope"] .lesson').click();
  await p.locator(".observe-open").waitFor({state:"attached"});
  assert.equal(await p.locator("html").getAttribute("data-electro"),ids[5]);
  for(const id of ids) {
    await p.locator('.series a[href="../'+id+'/index.html"]').click();
    await p.locator(".observe-open").waitFor({state:"attached"});
    assert.equal(await p.locator("html").getAttribute("data-electro"),id);
  }
  await p.locator(".sim-shell-back").click();
  await p.locator(".sim-card").first().waitFor();
  assert.equal(await p.locator("#search").inputValue(),"静電気実験");
  return {search:names,location:p.url()};
}
(async()=>{
  const browser=await launch();
  const report={base,results,errors};
  try{
    const c=await browser.newContext({viewport:{width:1280,height:720},hasTouch:true,reducedMotion:"reduce"});
    const p=await c.newPage();
    p.setDefaultTimeout(12500);events(p);
    for(const id of ids){
      try {
        const result=await experiment(p,id);
        result.widths=await sizes(p,id);
        results.push(result);console.log(id,"PASS");
      }catch(err){
        console.error(id,String(err).slice(0,220),err.stack.split("\n").find(x=>x.includes("verify-electrostatics")));
        errors.push([id,String(err).slice(0,280)]);
        await p.setViewportSize({width:1280,height:720});
      }
    }
    await p.emulateMedia({reducedMotion:"no-preference"});
    report.movement=await movement(p);
    if(!localFile)report.catalog=await catalog(p);
    await c.close();
    assert.deepEqual(errors,[]);
    console.log("All six experiments passed",results.length,"screens",results.flatMap(x=>x.widths).length);
  } finally {
    dump(label+"-electrostatics",report);
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
