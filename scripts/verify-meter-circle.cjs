// node scripts/verify-meter-circle.cjs <base-url> <label>
"use strict";
const assert=require("node:assert/strict");
const {launch,base,label,path,dump}=require("./lesson-checks.cjs");

async function run(){
  const browser=await launch(), engine=browser.browserType().name();
  const out={base,engine,marks:[],errors:[],pass:false};
  const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true,reducedMotion:"no-preference"});
  p.setDefaultTimeout(5000);
  p.on("pageerror",e=>out.errors.push(e.message));
  p.on("console",m=>{if(["warning","error"].includes(m.type()))out.errors.push(m.text().slice(0,180));});
  const at=s=>p.locator(s), click=id=>at("#"+id).click();
  const pins=async(...ids)=>{for(const id of ids)await at("[data-pin="+id+"]").click();};
  const row=n=>at("[data-row='"+n+"']").click(), answer=n=>at("#answer").fill(n);
  const mark=at("#correctMark");
  const start=async query=>{
    await p.goto(new URL("simulators/meter-lab/"+query,base).href);
    await at("[data-part=P],#scaleView[open]").first().waitFor({state:"attached"});
    // Track the actual hidden/visible transitions, including any brief false positive.
    await mark.evaluate(el=>{
      window.marks=[];
      new MutationObserver(()=>{
        const last=window.marks.at(-1);
        if(!el.hidden && (!last || last.end))
          window.marks.push({start:performance.now()});
        if(el.hidden && last && !last.end) last.end=performance.now();
      }).observe(el,{attributes:true,attributeFilter:["hidden"]});
    });
  };
  const count=()=>p.evaluate(()=>window.marks.length);
  const off=async n=>{
    assert.equal(await mark.isVisible(),false);
    assert.equal(await count(),n);
  };
  const check=async(name,modal,still=false)=>{
    await p.waitForFunction(()=>{
      const m=document.querySelector("#correctMark");
      const style=getComputedStyle(m.querySelector("svg"));
      return !m.hidden && parseFloat(style.strokeDashoffset)<1 && +style.opacity>.95;
    },null,{timeout:1500});
    const info=await mark.evaluate(el=>{
      const r=el.getBoundingClientRect(),svg=el.querySelector("svg");
      const stroke=getComputedStyle(el.querySelector("circle:last-child"));
      return {dialog:!!el.closest("dialog[open]"),noClick:getComputedStyle(el).pointerEvents==="none",
        inView:r.x>=-1 && r.y>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1,
        size:Math.round(r.width),round:Math.abs(r.width-r.height)<1,
        color:stroke.stroke,still:getComputedStyle(svg).animationName==="none"};
    });
    assert(info.noClick&&info.inView&&info.size>=145&&info.round,JSON.stringify(info));
    assert.equal(info.dialog,modal);assert.equal(info.still,still);
    assert.equal(info.color.replaceAll(" ",""),"rgb(237,36,49)");
    if(process.env.SIM_RESULTS)await p.screenshot({path:path.join(process.env.SIM_RESULTS,label+"-circle-"+name+".png")});
    await mark.waitFor({state:"hidden",timeout:1800});
    const ms=await p.evaluate(()=>{const m=window.marks.at(-1);return Math.round(m.end-m.start);});
    assert(ms>=740&&ms<1300,"mark duration "+ms);
    out.marks.push({name,...info,ms});
  };
  try{
    await start("?start=wired&measure=voltage");
    await click("power");await off(0);await click("power");
    await click("addV");await pins("AL","VL","AR","V2");await click("power");
    assert.match(await at("#feedback").textContent(),/^正解.*3 V/);
    await check("board",false);
    await click("showValues");await click("wireMode");await click("wireMode");
    await at("[data-meter-size='0.64']").click();await off(1);
    await click("power");await click("power");assert(await mark.isVisible());
    await click("power");await off(2);
    await click("power");assert(await mark.isVisible());
    await click("lens");await off(3);
    await row(2);await answer("3");await click("checkAnswer");
    await check("live",true);
    await click("newProblem");await off(4);
    await click("closeDial");await click("power");await click("power");
    assert(await mark.isVisible());await click("next");await off(5);
    out.next=true;

    await start("?mode=practice");
    await click("checkAnswer");await row(1);await answer("320");await click("checkAnswer");
    await row(2);await answer("abc");await click("checkAnswer");
    await answer("310");await click("checkAnswer");await off(0);
    await answer("320");await at("#answer").press("Enter");
    assert.match(await at("#judge").textContent(),/^正解.*320/);
    await check("practice",true);
    await click("newProblem");await click("reveal");await off(1);
    await click("showV");await row(3);await answer("1.8");await click("checkAnswer");
    assert(await mark.isVisible());await click("newProblem");await off(2);
    out.rejectAndReveal=true;

    await start("?start=wired");await pins("PL","PR");await click("power");
    await at("#alert[open]").waitFor();await off(0);await at("#alert [data-close]").click();
    await click("free");await click("addP");await click("addL");await pins("PL","AL","PR","AR");
    await click("power");assert.match(await at("#feedback").textContent(),/回路に電流/);
    await off(0);out.shortAndFree=true;

    await p.emulateMedia({reducedMotion:"reduce"});
    await p.setViewportSize({width:390,height:844});
    await start("?values=hide");await click("addM");await pins("PL","ML","AL","M2","PR","AR");
    await at("#power").tap();await check("portrait",false,true);
    await at("#power").tap();await off(1);
    await p.setViewportSize({width:667,height:375});
    await at("#power").tap();await check("scrolled",false,true);
    await start("?mode=practice");await row(2);await answer("３２０");
    await at("#checkAnswer").tap();await check("landscape",true,true);
    await start("?mode=practice");await row(2);await answer("320");
    await at("#checkAnswer").tap();assert(await mark.isVisible());
    await at("#closeDial").tap();await mark.waitFor({state:"hidden",timeout:500});
    await off(1);
    assert.deepEqual(out.errors,[]);out.pass=true;
    console.log("Correct marks OK",engine,out.marks.map(m=>m.name+" "+m.ms+"ms").join(", "));
  }finally{
    dump(label+"-circle",out);
    await browser.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
