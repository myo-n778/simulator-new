// Run with SIM_BROWSER=webkit or CHROME_CHANNEL=chrome, using a local or published base URL.
// node scripts/verify-observation.cjs http://127.0.0.1:8765/ observation "." 2
"use strict";

const assert = require("node:assert/strict");
const {base,label,versions,launch,each,dump} = require("./lesson-checks.cjs");

function layout() {
  const visible=n=>n.getClientRects().length && n.offsetWidth && n.offsetHeight &&
    !n.closest("[hidden],[inert],details:not([open])") && getComputedStyle(n).visibility!=="hidden";
  const boxes=selector=>[...document.querySelectorAll(selector)].filter(visible).map(n=>n.getBoundingClientRect());
  const sliders=boxes("input[type=range]").filter(rect=>rect.width>rect.height);
  const targets=boxes("canvas,.js-plotly-plot,svg#water,svg#board").filter(r=>r.width>=130 && r.height>=80 && r.bottom>0);
  return {
    overflow:document.documentElement.scrollWidth-innerWidth,
    sliders:sliders.length,
    smallest:sliders.length ? Math.min(...sliders.map(r=>Math.round(r.height))) : null,
    below:targets.length>0 && targets.every(r=>r.top>=innerHeight) && sliders.some(s=>s.top>=0 && s.bottom<=innerHeight)
  };
}

async function checkNames(page) {
  const missing=[];
  for (const role of ["slider","spinbutton","checkbox","combobox","button","radio"]) {
    const nodes = page.getByRole(role,{name:/^$/});
    const ids=await nodes.evaluateAll(list=>list
      .filter(n=>n.getClientRects().length && n.offsetWidth && n.offsetHeight && !n.closest("[hidden],details:not([open]),[inert]"))
      .map(n=>n.id || n.tagName));
    missing.push(...ids.map(id=>role+"/"+id));
  }
  assert.deepEqual(missing,[],"unnamed: "+missing.join(","));
}

// The reset, condition change and two reads run in a single JS task. An
// animation frame cannot create a false change between the two samples.
function checkModelControls() {
  const field = key=>document.getElementById("condition-"+key);
  const trigger = n=>n.dispatchEvent(new Event("input",{bubbles:true}));
  const canvas=document.querySelector(".lab-canvas");
  const reset=document.querySelector("[data-action=reset]");
  const trials=[];
  for (const n of document.querySelectorAll(".lab-field :is(input,select)")) {
    reset.click();
    if (n===field("iceT")) { field("mode").value="ice"; trigger(field("mode")); }
    if (n===field("turnDensity")) { field("shape").value="solenoid"; trigger(field("shape")); }
    if (n.disabled || !n.offsetWidth || n.labels?.[0]?.control!==n) throw Error("control unavailable: "+n.id);
    const previous=n.value, image=canvas.toDataURL();
    if (n.tagName==="SELECT") n.selectedIndex=(n.selectedIndex+1)%n.options.length;
    else {
      n.value=Number(n.min)+.72*(Number(n.max)-Number(n.min));
      if (n.value===previous) n.value=n.min;
    }
    trigger(n);
    if (n.value===previous || canvas.toDataURL()===image) throw Error("no drawing change: "+n.id);
    trials.push([n.id,previous,n.value]);
  }
  reset.click();
  return trials;
}

// Exclude the labels and the coil from the colour measurements. The
// min/max rows give the visible height of the trace, independent of DPR.
function traceBounds(canvas, ink) {
  const {width:w,height:h}=canvas, pixels=canvas.getContext("2d").getImageData(0,0,w,h).data;
  let left=w,right=0,top=h,bottom=0;
  const decay=ink==="marker";
  // The blue current legend sits above the first cycle.
  const x0=decay ? .045 : ink==="amps" ? .73 : .535;
  for(let y=Math.floor(h*.12);y<h*.9;y++){
    for(let x=Math.floor(w*x0);x<w*(decay ? .65 : .956);x++){
      const index=4*(y*w+x);
      const [r,g,b]=[pixels[index],pixels[index+1],pixels[index+2]];
      const on=ink==="emf" ? b-r>60 && b-g>80 && r>80 :
        ink==="amps" ? b-r>68 && g-r>25 && b-g>42 : r-g>94 && r-b>84;
      if(!on)continue;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
  }
  return {height:(bottom-top+1)/h,x:(left+right)/(2*w),y:(top+bottom)/(2*h)};
}

async function checkSpecial(page, v) {
  const el=s=>page.locator(s);
  const wait=ms=>page.waitForTimeout(ms);
  // These controls belong to the original 2D pages only. The 3D versions
  // use their own canvases and take part in the generic capture test.
  if (v.key==="electromagnetic-induction") {
    const canvas=el(".lab-canvas");
    const a=await canvas.evaluate(traceBounds,"emf");
    await el("#condition-turns").fill("200");
    const b=await canvas.evaluate(traceBounds,"emf");
    assert(a.height>.2 && Math.abs(b.height/a.height-2)<.08,"coil on main graph "+JSON.stringify([a,b]));
    return {a,b};
  }
  if (v.key==="ac-circuit") {
    await el("#condition-voltage").fill("48");
    const amps=Number.parseFloat(await el(".lab-readout strong").nth(3).innerText());
    assert(Math.abs(amps-48/Math.hypot(20,10*Math.PI-200/Math.PI))<.00051);
    return {amps};
  }
  if (v.key==="radioactive-decay") {
    await el('[data-action=step]').click();
    assert.match(await el(".lab-status").innerText(),/24\.2 s/);
    await el('[data-action=reset]').click();
    await el("#condition-halfLife").fill("22");
    return {remaining:await el(".lab-readout strong").nth(1).innerText()};
  }
  if (v.key==="photoelectric-effect") {
    const emission=()=>el(".lab-readout strong").last().innerText();
    assert.equal(await emission(),"あり");
    await el("#condition-frequency").fill("4");
    assert.equal(await emission(),"なし");
    return {emission:await emission()};
  }
  if (v.id==="phase-diagram") {
    const temp=el("#condition-temperature"),pressure=el("#condition-logPressure");
    const phase=()=>el(".lab-readout strong").nth(1).innerText();
    const states=[];
    for (const [log,t,expected] of [
      ["0","-5","固体"],["0","25","液体"],["0","150","気体"],
      ["-3","-50","固体"],["-3","10","気体"],["-2.2","0.3","液体"],
      ["2.5","400","超臨界流体"],["0","150","気体"]
    ]) {
      await pressure.fill(log);await temp.fill(t);
      assert.equal(await phase(),expected);
      states.push([log,t,expected]);
    }
    return {states};
  }
  if (v.id==="prism-dispersion") {
    const angles=[];
    for (const nm of [700,550,400]) {
      await el("#condition-wavelength").fill(String(nm));
      const d=Number.parseFloat(await el(".lab-readout strong").nth(1).innerText());
      const index=1.5046+.0042/(nm/1000)**2;
      const minimum=360/Math.PI*Math.asin(index*Math.sin(Math.PI/8))-45;
      assert(Math.abs(d-minimum)<.0051);
      angles.push(d);
    }
    assert(angles[2]>angles[1]&&angles[1]>angles[0]);
    return {angles};
  }
  if (v.id==="polarization" && !v.key.endsWith("-3d")) {
    const at90=el("#condition-angle");
    await at90.fill("90");
    const values=await el(".lab-readout strong").allTextContents();
    assert.deepEqual(values.slice(0,3).map(parseFloat),[0,0,0]);
    return {values};
  }
  if (v.id==="forced-resonance") {
    assert.equal(await el("#condition-damping").inputValue(),"0.15");
    const amplitude=async()=>parseFloat(await el(".lab-readout strong").first().textContent());
    const initial=await amplitude();
    await el("#condition-force").fill("10");
    const doubled=await amplitude();
    assert(Math.abs(doubled-2*initial)<.00002);
    return {initial,doubled};
  }
  if (v.id==="entropy-process") {
    await el("#condition-heatCapacity").fill("1000");
    const value=parseFloat(await el(".lab-readout strong").nth(3).textContent());
    assert(Math.abs(value-1000*Math.log(390**2/(500*280)))<.001);
    return {value};
  }
  if (v.id==="wave-packet") {
    const speeds=()=>el(".lab-readout strong").allTextContents().then(rows=>rows.slice(0,2).map(parseFloat));
    assert.deepEqual(await speeds(),[2.229,2.94]);
    await el("#condition-k1").fill("10");
    const equal=await speeds();
    assert.deepEqual(equal,[2.3,3.1]);
    assert.match(await el(".lab-readouts").innerText(),/極限値/);
    return {equal};
  }
  if (v.id==="wave-reflection") {
    assert.equal(await el("#scaleMode").inputValue(),"fixed");
    await el("#time").fill("18.75");
    await wait(120);
    const displacement=()=>el("#freeSum").evaluate(n=>Number(n.textContent));
    const a=await displacement();
    await el("#amplitude").fill("1.85");await wait(110);
    const b=await displacement();
    assert.equal(a,-2);assert.equal(b,-3.7);
    await el("#scaleMode").selectOption("auto");
    assert.equal(await displacement(),b);
    await el("#scaleMode").selectOption("fixed");
    await el("#seeReflection").click();
    return {a,b};
  }
  if (v.id==="wave") {
    const height=()=>el("#plot path.js-line").first().evaluate(n=>n.getBoundingClientRect().height);
    assert.equal(await el("#waveScale").inputValue(),"fixed");
    const h=await height();
    await el("#A").fill("3.85");
    await page.waitForFunction(before=>document.querySelector("#plot path.js-line").getBoundingClientRect().height>3.7*before,h);
    const ratio=await height()/h;
    assert(Math.abs(ratio-3.85)<.04,"amplitude changed but diagram did not scale");
    await el("#waveScale").selectOption("auto");
    await el("#waveScale").selectOption("fixed");
    return {ratio};
  }
  if (v.id==="doppler-effect" && await el(".lab-panel").count()) {
    await el(".lab-field-head label").first().click();
    assert.equal(await page.evaluate(()=>document.activeElement.id),"condition-frequency");
    await page.keyboard.press("ArrowRight");
    const change=await el(".lab-compare-change").textContent();
    assert.match(change,/440 Hz → 450 Hz/);
    return {change};
  }
  if (v.id==="string-standing-wave") {
    const before=parseFloat(await el(".lab-readout strong").nth(1).textContent());
    await el(".lab-field input[type=range]").first().fill("2.4");
    const after=parseFloat(await el(".lab-readout strong").nth(1).textContent());
    assert(Math.abs(after/before-1.5/2.4)<.001,"string length");
    return {before,after};
  }
  if (v.id==="radiation-shielding") {
    await el('[data-plate="aluminum"]').click();
    return {plate:"aluminum"};
  }
  if (v.id==="young-experiment") {
    await el("[data-key=slitGap]").fill("0.5");
    const value=await el(".interference-readout").innerText();
    assert.match(value,/2\.20 mm/);
    return {value};
  }
  if (v.id==="diffraction-grating") {
    await el("[data-key=observe]").fill("2");
    const result=await el(".interference-readout").innerText();
    assert.match(result,/10\.18°/);
    return {result};
  }
}

async function compare(page,v,model) {
  const el=s=>page.locator(s);
  const open=el(".observe-open");
  if(v.id==="coil-ring-induction") await el('[data-view="xy"]').click();
  await open.click();
  if (model) {
    await el(".lab-compare-pair canvas").first().waitFor();
    await page.waitForFunction(()=>[...document.querySelectorAll(".lab-compare-pair figcaption strong")].every(n=>n.textContent.trim()));
    const text=await el(".lab-compare-pair figcaption").allTextContents();
    assert.equal(text.length,2);
    if (["electromagnetic-induction","ac-circuit","radioactive-decay"].includes(v.id)) {
      const ink={"electromagnetic-induction":"emf","ac-circuit":"amps","radioactive-decay":"marker"}[v.id];
      const pictures=el(".lab-compare-pair canvas");
      const [a,b]=await Promise.all([0,1].map(i=>pictures.nth(i).evaluate(traceBounds,ink)));
      if(ink==="marker"){
        assert.match(text[0],/残存核数.*50 個/);
        assert.match(text[1],/残存核数.*187\.8 個/);
        assert(a.y>b.y+.15 && Math.abs(a.x-b.x)<.01,"time marker "+JSON.stringify([a,b]));
      } else {
        assert(a.height>.12 && Math.abs(b.height/a.height-2)<.12,"wave heights "+JSON.stringify([a,b]));
      }
    }
    if (v.id==="radiation-shielding") {
      assert.match(text[0],/紙 0\.1 mm.*β線の透過率.*100%/);
      assert.match(text[1],/アルミ板 4 mm.*β線の透過率.*　0%/);
    }
    if(v.id==="entropy-process"){
      // The same bar represents double the entropy change at double c.
      // Count the blue bar away from labels and its reference marker.
      const heights=await el(".lab-compare-pair canvas").evaluateAll(cs=>cs.map(c=>{
        const x=Math.floor(c.width*.43);
        const rgba=c.getContext("2d").getImageData(x,0,1,c.height).data;
        let pixels=0;
        for(let i=0;i<rgba.length;i+=4)
          if(rgba[i]<55 && rgba[i+1]>78 && rgba[i+1]<119 && rgba[i+2]>146) pixels++;
        return pixels;
      }));
      assert(heights[0]>8 && Math.abs(heights[1]/heights[0]-2)<.18,"entropy scale "+heights);
    }
    await el(".lab-compare-mode").selectOption("after");
    assert.equal(await el(".lab-compare-pair canvas:visible").count(),1);
    await el(".lab-compare-mode").selectOption("pair");
    await el(".lab-comparison > button").click();
    assert.equal(await el(".lab-compare-row").count(),0,"updated baseline");
    return text;
  }
  const save=el(".observe-popup .confirm");
  await save.waitFor();
  await save.click();
  await el(".observe-popup").waitFor({state:"hidden"});
  assert.equal(await open.getAttribute("aria-pressed"),"true");
  if (v.id==="meter-lab") {
    await el("#showValues").uncheck();
    await el("#wired").click();
    await el("#showValues").uncheck();
  }
  else if (v.id==="coil-ring-induction") {
    await el("#projection").check();
  }
  else if (v.id==="gravitation") {
    const group=el("details:has(#v0Mul) > summary");
    await group.click();
    await el("#v0Mul").fill("1.15");
    await group.click();
  }
  else if (v.id==="ideal-gas-process") {
    await el('input[name="absV"][value="2"]').check();
    await el("#execStep").click();
  }
  else if (v.id==="function-graph") {
    await el("#fnInput").fill("cos(x)");
    await el("#drawBtn").click();
    await page.waitForFunction(()=>document.querySelector("#fx0").textContent.includes("0.54"));
  }
  else if (v.id==="dice-roll") await el("#rollOnce").click();
  else if (v.id==="ohm-water") await el("#volts").fill("1.2");
  else {
    const input=el("input[type=range]:enabled:visible").first();
    if (await input.count()) await input.evaluate(n=>{
      const lo=Number(n.min||0),hi=Number(n.max||100),old=n.value;
      n.value=lo+.68*(hi-lo);
      if (n.value===old) n.value=lo+.25*(hi-lo);
      for (const type of ["input","change"]) n.dispatchEvent(new Event(type,{bubbles:true}));
    });
  }
  await page.waitForTimeout(140);
  await open.click();
  await save.waitFor();
  const text=await el(".observe-pair figcaption").allTextContents();
  assert.equal(text.length,2);
  const drawings=await el(".observe-pair :is(canvas,img,svg)").evaluateAll(nodes=>nodes.map(n=>{
    const b=n.getBoundingClientRect();
    if(b.width<50||b.height<18)return false;
    if (n instanceof HTMLImageElement) return n.complete && n.naturalWidth>20;
    if (n instanceof SVGElement) return n.children.length>0;
    const c=document.createElement("canvas");c.width=120;c.height=65;
    const ctx=c.getContext("2d");
    ctx.drawImage(n,0,0,120,65);
    return new Set(new Uint32Array(ctx.getImageData(0,0,120,65).data.buffer)).size>3;
  }));
  assert(drawings.length>=2 && drawings.every(Boolean),"empty saved drawing");
  if (v.id==="coil-ring-induction") {
    assert.match(text[0],/原点を通る断面/);
    assert.match(text[1],/全体の投影/);
    assert.match(text[1],/誘導電流 I₂/);
    assert.equal(await el(".observe-popup .view").locator("option").first().innerText(),"xy 投影図");
  }
  if (v.id==="ohm-water") assert(text[1].includes("1.2 V"));
  if (v.id==="meter-lab") {
    assert(text[1].includes("導線 2"));
    assert.doesNotMatch(text.join(" "),/電源の電圧|全体の電流|[0-9]\s*(mA|A|V)\b/);
  }
  if (v.id==="gravitation") {
    assert.match(text[1],/初期速度.*1\.15/);
    assert.match(text[1],/速さ.*km\/s/);
  }
  if (v.id==="ideal-gas-process") assert.match(text[1],/体積の設定.*2.*V=/);
  if (v.id==="function-graph") assert.match(text[1],/f\(x₀\) = 0\.54/);
  if (v.id==="ladder") assert.equal(text[1].match(/はしごの角度/g)?.length,1);
  if (v.id==="spring-oscillation" || v.id==="momentum")
    assert.doesNotMatch(text.join(" "),/(\d+\.\d+) \1(?:\D|$)/);
  await el(".observe-popup .arrange").selectOption("before");
  assert.equal(await el(".observe-pair figure").count(),1);
  await el(".observe-popup .arrange").selectOption("pair");
  return text;
}

async function check(browser,v) {
  const c=await browser.newContext({viewport:{width:1280,height:720},hasTouch:true});
  const page=await c.newPage(), row={key:v.key,errors:[],screens:{}};
  page.on("pageerror",e=>row.errors.push(e.message.slice(0,170)));
  page.setDefaultTimeout(8500);
  try {
    const nav=await page.goto(new URL(v.route,base).href,{timeout:30000});
    assert(nav.ok(),"HTTP "+nav.status());
    await page.locator(".observe-open").waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(310);
    row.model=Boolean(await page.locator(".lab-comparison").count());
    if (row.model) row.trials=await page.evaluate(checkModelControls);
    row.example=await checkSpecial(page,v);
    for (const [width,height] of [[1280,720],[1024,768],[820,1110],[360,800],[390,844]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
      await page.waitForTimeout(165);
      const info=await page.evaluate(layout);
      row.screens[width]=info;
      assert(info.overflow<=1,"page overflows "+width);
      assert(info.smallest===null || info.smallest>=34,"small control "+width+" "+info.smallest);
      assert(!info.below,"diagram below controls "+width);
      if (width===1280||width===390) await checkNames(page);
      if (width===1280) row.captions=await compare(page,v,row.model);
      if (width===390) {
        if (row.model) {
          await page.waitForFunction(()=>{
            const images=[...document.querySelectorAll(".lab-compare-pair canvas")];
            const scale=Math.min(devicePixelRatio || 1,2);
            return images.length===2 && images.every(canvas=>canvas.clientWidth>0 &&
              Math.abs(canvas.width/scale-canvas.clientWidth)<=1 &&
              Math.abs(canvas.height/scale-canvas.clientHeight)<=1);
          });
          const pair=page.locator(".lab-compare-pair");
          const stats=await pair.evaluate(n=>{
            const [a,b]=n.querySelectorAll("figure");
            return [a.offsetWidth/n.clientWidth,b.getBoundingClientRect().top-a.getBoundingClientRect().bottom,
              parseFloat(getComputedStyle(a.querySelector("strong")).fontSize)];
          });
          assert(stats[0]>.94 && stats[1]>=0 && stats[2]>=16,"small comparison");
          await page.locator(".lab-comparison summary").click();
        } else {
          assert(await page.locator(".observe-popup").evaluate(n=>n.scrollWidth<=n.clientWidth+1),"dialog overflow");
          await page.locator(".observe-popup .forget").click();
          await page.locator(".observe-head button").click();
          assert.equal(await page.locator(".observe-open").getAttribute("aria-pressed"),"false");
        }
      }
    }
    row.compared=true;
  } catch(e) {row.errors.push(e.message.slice(0,200));}
  finally {await c.close();}
  if (row.errors.length) console.error(v.key,row.errors[0]);
  return row;
}

(async()=>{
  const browser=await launch();
  try {
    const pattern=new RegExp(process.argv[4] || ".");
    const pages=versions.filter(v=>pattern.test(v.key));
    assert(pages.length);
    const rows=await each(pages,v=>check(browser,v),Number(process.argv[5])||2);
    dump(label+"-observation",rows);
    const fail=rows.filter(r=>r.errors?.length || !r.compared);
    console.log("controls",rows.reduce((n,r)=>n+(r.trials?.length||0),0),"observation",rows.length,"models",rows.filter(r=>r.model).length,"failed",fail.length);
    if (fail.length) process.exitCode=1;
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
