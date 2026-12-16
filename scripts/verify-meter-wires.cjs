// node scripts/verify-meter-wires.cjs <base-url> <label>
"use strict";
const assert=require("node:assert/strict");
const {launch,base,label,path,dump}=require("./lesson-checks.cjs");

async function run(){
  const b=await launch(), chrome=b.browserType().name()==="chromium";
  const out={base,engine:chrome?"chrome":"webkit",screens:[],errors:[],pass:false};
  const url=new URL("simulators/meter-lab/",base).href;
  const p=await b.newPage({viewport:{width:1366,height:768},hasTouch:true,reducedMotion:"reduce"});
  p.setDefaultTimeout(5500);
  p.on("pageerror",e=>out.errors.push(e.message));
  p.on("console",m=>{if(["warning","error"].includes(m.type()))out.errors.push(m.text().slice(0,180));});
  const at=s=>p.locator(s), click=id=>at("#"+id).click(), pin=id=>at("[data-pin="+id+"]");
  const wire=i=>at('[data-wire="'+i+'"]');
  const point=(x,y)=>p.evaluate(([x,y])=>{
    const q=new DOMPoint(x,y).matrixTransform(document.querySelector("#board").getScreenCTM());
    return [q.x,q.y];
  },[x,y]);
  const read=id=>at("#"+id).textContent();
  const go=async extra=>{
    await p.goto(url+extra);
    assert.match(await p.title(),/電流計と電圧計/);
    await at("[data-part=P]").waitFor();
  };
  const shot=async name=>{
    if(!process.env.SIM_RESULTS)return;
    dump(label+"-wires",out);
    await p.screenshot({path:path.join(process.env.SIM_RESULTS,label+"-wire-"+name+".png")});
  };
  const drag=async(start,end,interrupt=false)=>{
    const a=await point(...start),d=await point(...end);
    await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...d,{steps:9});
    if(interrupt)await p.keyboard.press("Escape");
    await p.mouse.up();
  };
  const pathD=i=>wire(i).locator(".under").getAttribute("d");
  const count=()=>at("[data-wire]").count();
  const bends=()=>at("[data-bend]").evaluateAll(nodes=>nodes.map(n=>{
    const {e,f}=n.transform.baseVal.getItem(0).matrix;
    return [e,f];
  }));
  // WebKit rounds mouse positions to CSS pixels before inverting the SVG transform.
  const expectBends=async expected=>{
    const actual=await bends();assert.equal(actual.length,expected.length);
    expected.forEach(([x,y],i)=>assert(Math.abs(x-actual[i][0])<=2 && Math.abs(y-actual[i][1])<=2,
      JSON.stringify({actual,expected})));
  };
  const state=()=>p.evaluate(()=>({
    live:document.querySelector("#power").getAttribute("aria-checked"),
    wires:[...document.querySelectorAll("[data-wire]")].sort((a,b)=>a.dataset.wire-b.dataset.wire)
      .map(el=>[el.dataset.a,el.dataset.b,el.dataset.flow]),
    reading:document.querySelector("#readV").textContent,
    angle:document.querySelector("[data-part=V] .instrument")?.dataset.angle,
    feedback:document.querySelector("#feedback").textContent,
    light:document.querySelector("[data-part=A] [data-watts]").dataset.watts
  }));
  const geometry=async()=>{
    const issues=await p.evaluate(()=>{
      const result=[];
      for(const el of document.querySelectorAll("[data-wire] .under")){
        const {a,b,wire}=el.parentNode.dataset,L=el.getTotalLength();
        for(const [t,pin] of [[0,a],[L,b]]){
          const point=el.getPointAtLength(t),g=document.querySelector("[data-pin="+pin+"]");
          const m=g.transform.baseVal.getItem(0).matrix;
          if(Math.hypot(point.x-m.e,point.y-m.f)>.2)result.push("wrong endpoint "+wire);
        }
        for(const group of document.querySelectorAll("[data-part]")){
          const r=group.querySelector(".selection");
          if(!r)continue;
          const box=r.getBBox(),{e,f}=group.transform.baseVal.getItem(0).matrix;
          const id=group.dataset.part;
          // The portions directly under the two physical connectors are expected.
          for(let t=0;t<L;t+=2){
            if(id===a[0]&&t<65||id===b[0]&&L-t<65)continue;
            const {x,y}=el.getPointAtLength(t);
            if(x>e+box.x+.5&&x<e+box.x+box.width-.5&&y>f+box.y+.5&&y<f+box.y+box.height-.5){
              result.push({wire,id,x,y});break;
            }
          }
        }
      }
      return result;
    });
    assert.deepEqual(issues,[]);
  };
  try{
    await go("?start=wired&measure=voltage");await click("addV");
    for(const t of ["AL","VL","AR","V2"])await pin(t).click();
    await click("power");
    const live=await state();
    assert.equal(live.live,"true");assert.equal(live.reading,"3 V");
    assert.match(live.feedback,/正解/);
    await geometry();await shot("before");
    const original=await pathD(0);
    await p.mouse.move(...await point(309,267));
    assert.equal(await at("[data-pin].trace").count(),2);
    assert.match(await read("fromPin"),/電池/);assert.match(await read("toPin"),/豆電球 A/);
    await drag([309,267],[147,259]);
    const moved=await pathD(0);
    assert.notEqual(moved,original);
    await expectBends([[147,259]]);
    assert.deepEqual(await state(),live);await geometry();
    await shot("live");
    await drag([147,259],[178,249],true);
    assert.equal(await pathD(0),moved);
    await drag([147,259],[185,225]);
    await expectBends([[185,225]]);
    await click("undo");assert.equal(await pathD(0),moved);
    await click("redo");assert.deepEqual(await state(),live);
    await click("wireMode");await wire(0).press("Enter");
    assert.equal(await count(),4);
    await expectBends([[185,225]]);
    const source=await wire(0).locator(".under").evaluate(el=>{
      const L=el.getTotalLength();
      for(let t=24;t<L-30;t+=3){
        const {x,y}=el.getPointAtLength(t),q=el.getPointAtLength(t).matrixTransform(el.getScreenCTM());
        if(y<310||y>380)continue;
        if(document.elementFromPoint(q.x,q.y)?.closest("[data-wire]")===el.parentNode)return [x,y];
      }
    });
    assert(source);
    await drag(source,[232,335]);
    await expectBends([[232,335],[185,225]]);
    assert.deepEqual(await state(),live);await shot("two");
    await at('[data-bend="1"]').click();
    await expectBends([[232,335]]);
    await at('[data-bend="0"]').press("ArrowLeft");
    await expectBends([[222,335]]);
    await click("autoWire");assert.equal(await pathD(0),original);
    await click("undo");assert.notEqual(await pathD(0),original);assert.deepEqual(await state(),live);
    await click("wiring");await at("#wireList input").first().click();
    assert.equal(await at('[data-wire="0"].trace').count(),1);
    await expectBends([[222,335]]);
    await click("wireMode");await click("arrange");assert.equal(await pathD(0),original);
    assert.deepEqual(await state(),live);
    // Move a part onto a bend, change scale, return to a previous circuit,
    // then remove an earlier lead. The edited route belongs to its pin pair.
    await drag([309,267],[147,259]);
    await drag([450,110],[147,259]);
    await geometry();assert.deepEqual(await state(),live);
    await click("undo");assert.equal(await pathD(0),moved);
    await at('[data-meter-size="0.64"]').click();await geometry();
    assert.deepEqual(await state(),live);
    await click("task");assert.equal(await count(),0);
    await click("wired");await click("wiring");await at("#wireList input").first().click();
    await expectBends([[147,259]]);
    await click("wireMode");await click("arrange");
    await wire(3).press("ArrowDown");
    assert.equal((await bends()).length,1);
    const via=await bends();await pin("V3").click();
    await click("wiring");await at("#wireList button").first().click();
    await at("#wireList input").last().click();
    await expectBends(via);assert.match(await read("traceLabel"),/3 V/);
    assert.equal(await wire(2).locator(".jacket").first().getAttribute("stroke"),"#ffd34f");
    await p.keyboard.press("Escape");await click("undo");await click("undo");
    assert.equal(await count(),4);assert.equal(await wire(3).getAttribute("data-b"),"V2");
    await click("wiring");await at("#wireList input").last().click();await expectBends(via);
    await click("zoom");await geometry();await click("zoom");
    await click("reset");assert.equal(await count(),2);assert.equal((await bends()).length,0);
    out.replug=true;
    out.manual=true;

    // Previously a lead to A went behind B and a second one behind the battery.
    await go("?circuit=series&start=wired");
    await drag([310,110],[170,330]);await drag([590,110],[338,110]);await drag([170,330],[540,110]);
    for(const [id,x] of [["A",540],["B",338]]){
      const [u,v]=await at("[data-part="+id+"]").evaluate(el=>{
        const m=el.transform.baseVal.getItem(0).matrix;return [m.e,m.f];
      });
      assert(Math.abs(u-x)<=2 && Math.abs(v-110)<=2,JSON.stringify({id,x,u,v}));
    }
    await click("power");await geometry();await shot("close");
    out.reversed=true;
    await go("?circuit=mixed&start=wired");
    await click("addV");await click("addM");
    for(const t of ["VL","AL","V2","BR","ML","BL","M2","AR"])await pin(t).click();
    await geometry();await p.mouse.move(7,7);await shot("bridges");
    assert(await at('[data-wire]:not([data-bridges="0"])').count());
    await click("wiring");await at("#wireList input").nth(9).click();
    assert.equal(await at('[data-wire="9"].trace').count(),1);
    assert.equal(await at('[data-wire]').last().getAttribute("data-wire"),"9");
    await geometry();await shot("trace");
    for(const [width,height] of [[1440,900],[1366,768],[1280,720],[1024,768],[961,640],[820,1180],[768,1024],[667,375],[540,720],[430,930],[390,844],[360,800],[320,640]]){
      await p.setViewportSize({width,height});
      const check=await p.evaluate(()=>{
        const issue=[];
        for(const selector of [".toolbar","#tracePanel","#lab","#wireMode","#cableTip","#viewport"]){
          const el=document.querySelector(selector);
          if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)issue.push(selector);
        }
        if(document.documentElement.scrollWidth>innerWidth+1)issue.push("body");
        if(document.querySelector("vite-error-overlay,nextjs-portal,[data-nextjs-dialog-overlay]"))issue.push("overlay");
        return issue;
      });
      out.screens.push({width,height,check});assert.deepEqual(check,[],width+" wide");
      if(width===390)await shot("portrait");
    }
    await p.setViewportSize({width:1024,height:768});
    await go("?start=wired");
    const start=await point(309,270);
    await p.touchscreen.tap(...start);
    assert.equal(await count(),1);
    await click("undo");await click("wireMode");await p.touchscreen.tap(...start);
    assert.equal(await count(),2);assert.equal(await at("[data-pin].trace").count(),2);
    if(chrome){
      const client=await p.context().newCDPSession(p);
      const finger=async (src,to,cancel=false)=>{
        const [x,y]=await point(...src),[u,v]=await point(...to);
        const send=(type,j)=>client.send("Input.dispatchTouchEvent",{type,touchPoints:j==null?[]:[
          {id:1,x:x+(u-x)*j,y:y+(v-y)*j,radiusX:3,radiusY:3}]});
        await send("touchStart",0);
        for(let k=1;k<=10;k++)await send("touchMove",k/10);
        await send(cancel?"touchCancel":"touchEnd");
      };
      const prev=await pathD(0);await finger([309,270],[187,260],true);
      assert.equal(await pathD(0),prev);
      await finger([309,270],[187,260]);
      await expectBends([[187,260]]);
      await finger([187,260],[126,207]);
      await expectBends([[126,207]]);
      assert.equal(await count(),2);await geometry();out.touchDrag=true;
      await client.detach();
    }
    out.touch=true;out.bridges=true;
    assert.deepEqual(out.errors,[]);out.pass=true;
    console.log("Wire editing verified",out.engine,out.screens.length,"viewports",out.touchDrag?"with touch drag":"with tap");
  }finally{
    dump(label+"-wires",out);
    if(!out.pass)await shot("failed").catch(()=>{});
    await b.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
