// node scripts/verify-meter-lab.cjs --model | <base-url> <label>
"use strict";
const assert = require("node:assert/strict");
const lab = require("../simulators/meter-lab/model.js");
function testModel() {
  const equal = (a,b) => assert.ok(Math.abs(a-b)<1e-9, a+" ≠ "+b);
  const {preset, part, solve, assess, canWire, values} = lab;
  let boards=0, readings=0, wrong=0;
  const place = (b, id, value) => b.parts.push({...part(id,0,0),value});
  function insert(b, idx, reversed=false, range=5) {
    place(b,"M",range);
    const neg="M"+(1+values.amp.indexOf(range));
    const [a,c] = b.wires.splice(idx,1)[0];
    b.wires.push([a,reversed?neg:"ML"],[reversed?"ML":neg,c]);
  }
  function tap(b,id,reverse=false,max=15) {
    place(b,"V",max);
    const neg="V"+(1+values.volt.indexOf(max));
    b.wires.push([id+"L",reverse?neg:"VL"],[reverse?"VL":neg,id+"R"]);
  }
  for (const name of ["single","series","parallel","mixed"]) {
    const bulbs = lab.circuits[name].bulbs;
    const pair = name==="series" || name==="mixed";
    for (const emf of values.battery) for (const a of values.lamp)
      for (const b of (bulbs.length>1 ? values.lamp : [10]))
        for (const c of (bulbs.length>2 ? values.lamp : [10])) {
          const board = preset(name), setting={A:a,B:b,C:c,P:emf};
          for (const p of board.parts) if (p.id in setting) p.value=setting[p.id];
          const r = solve(board);
          const I = { A:emf/(pair?a+b:a), B:emf/(pair?a+b:b), C:emf/c };
          const supply = I.A+(pair?0:name==="parallel"?I.B:0)+(name==="mixed"?I.C:0);
          equal(r.supply,supply);
          equal(r.power, supply*emf);
          assert.equal(r.fault,null);
          boards++;
          const returnIdx=board.wires.length-1;
          for (const id of bulbs) {
            equal(r.bulbs[id].amps,I[id]);
            equal(r.bulbs[id].volts,I[id]*setting[id]);
            for (let i=0;i<board.wires.length;i++) {
              // Independent expectation from the preset drawing.
              const branch=name==="single"||name==="series"?"all":
                i===0||i===returnIdx?"total":i<returnIdx-2?(name==="parallel"?"A":"AB"):(name==="parallel"?"B":"C");
              const expected=branch==="total"?"trunk":(branch==="all"||branch.includes(id))?"ok":"branch";
              const t=structuredClone(board);
              insert(t,i);
              tap(t,id);
              const s = solve(t);
              equal(s.meters.M.reading,r.flows[i]);
              equal(s.meters.V.reading, I[id]*setting[id]);
              equal(s.power,emf*supply);
              assert.equal(assess(t,s,id,"M"),expected, name+"/"+i+"/"+id);
              assert.equal(assess(t,s,id,"V"),"ok");
              assert.equal(s.fault,null);
              readings+=2;
              if(expected!=="ok")wrong++;
            }
          }
        }
  }
  const check=(b,code,id="A",meter="M")=>assert.equal(assess(b,solve(b),id,meter),code);
  let b=preset("single");
  insert(b,0,true);
  check(b,"reverse");
  b=preset("single"); tap(b,"A",true); check(b,"reverse","A","V");
  b=preset("parallel"); insert(b,0); check(b,"trunk");
  b.wires.at(-1)[0]="M2";
  check(b,"trunk");  // exactly full scale is allowed
  b.wires.at(-1)[0]="M3";
  check(b,"over");
  b=preset("single"); b.parts[0].value=4.5; tap(b,"A",false,3); check(b,"over","A","V");
  b=preset("parallel"); tap(b,"B"); check(b,"ok","A","V"); // same two nodes
  b=preset("series"); tap(b,"B"); check(b,"ends","A","V");
  b=preset("series"); b.parts[2].value=10; tap(b,"B"); check(b,"ends","A","V");
  b=preset("single"); b.wires.push(["PL","PR"]); check(b,"short");
  b=preset("single"); place(b,"M",5); b.wires.push(["AL","ML"],["AR","M1"]);
  check(b,"short"); assert.equal(solve(b).fault.id,"M");
  b=preset("series"); b.wires.push(["AL","AR"]); check(b,"bypass");
  b=preset("single"); insert(b,0); b.wires.push(["ML","M1"]); check(b,"bridgeA");
  b=preset("single"); place(b,"V",3); b.wires[0]=["PL","VL"]; b.wires.push(["V3","AL"]);
  check(b,"seriesV","A","V");
  b=preset("single"); insert(b,1); b.wires[0].reverse();
  check(b,"ok"); equal(solve(b).flows[0],-0.3);
  b=preset("free"); check(b,"noBattery");
  b.parts.push(part("P",0,0)); tap(b,"P"); check(b,"sourceV");
  b.parts.push(part("D",0,0)); b.wires.push(["PL","DR"],["DL","PR"]);
  check(b,"live"); equal(solve(b).bulbs.D.amps,-0.2);
  assert.ok(!canWire(b,"PL","PL")&&!canWire(b,"DR","PL")&&!canWire(b,"PL","XX"));
  for(const [i,limit] of values.amp.entries()) {
    b=preset("single"); insert(b,0,false,limit);
    assert.equal(lab.socket(b,"M"),"M"+(i+1));
    equal(solve(b).meters.M.max,limit);
    check(b,i===2?"over":"ok");
    const other="M"+((i+1)%3+1);
    assert(!canWire(b,other,"AR"));
    b.wires.push([other,"AR"]);check(b,"jack");
  }
  for(const [i,limit] of values.volt.entries()) {
    b=preset("single"); tap(b,"A",false,limit);
    assert.equal(lab.socket(b,"V"),"V"+(i+1));
    equal(solve(b).meters.V.max,limit);
    check(b,"ok","A","V");
  }
  console.log({boards,readings,wrong,edgeCases:"passed"});
}
if (process.argv[2]==="--model") testModel();

async function testUI() {
  const {base, label, launch, dump, fs, path} = require("./lesson-checks.cjs");
  const b=await launch(), url=new URL("simulators/meter-lab/",base).href;
  const out={base, engine:process.env.SIM_BROWSER||"chrome",tasks:[],warnings:[],catalogIcons:[],errors:[],faults:[],sizes:[],ranges:[]};
  const p=await b.newPage({viewport:{width:1366,height:768}});
  const watch=page=>{
    page.setDefaultTimeout(6500);
    page.on("pageerror",e=>out.errors.push(e.message));
    page.on("console",m=>{
      if(!["error","warning"].includes(m.type()))return;
      const where=m.location().url;
      if (where && new URL(where,base).pathname==="/favicon.ico" && m.text().includes("404"))
        out.catalogIcons.push(where);
      else out.warnings.push([where,m.text().slice(0,200)]);
    });
    page.on("response",r=>{if(r.status()>=400)out.errors.push([r.status(),r.url()]);});
  };
  watch(p);
  const at=q=>p.locator(q), click=id=>at("#"+id).click();
  const text=async id=>(await at("#"+id).textContent()).trim();
  const pin=t=>'[data-pin="'+t+'"]',jack=t=>'[data-jack="'+t+'"]';
  const join=async(a,b)=>{await at(pin(a)).click();await at(pin(b)).click();};
  const shot=async name=>{
    if (!process.env.SIM_RESULTS) return;
    // dump() verifies the output location before any screenshot is saved.
    dump(label+"-meter-lab",out);
    await p.waitForTimeout(660);
    await p.screenshot({path:path.join(process.env.SIM_RESULTS,label+"-"+name+".png")});
  };
  const direct=async(q="",wired=true)=>{
    const dest=new URL(url+q);
    if(wired) dest.searchParams.set("start","wired");
    const r=await p.goto(dest.href);
    assert(r.ok(),String(r.status()));
    assert.match(await p.title(),/電流計と電圧計/);
    await at("#board [data-pin]").first().waitFor();
  };
  const point=async q=>{
    const r=await at(q).boundingBox(); assert(r,q);
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  };
  // Click the actual visible wire, not the center of its bounding box.
  const cut=async i=>{
    const q='[data-wire="'+i+'"]',before=await at("[data-wire]").count();
    const spot=await at(q+" .under").evaluate(el=>{
      for(const fraction of [.5,.33,.7,.25,.78,.42,.57]){
        const p=el.getPointAtLength(fraction*el.getTotalLength()).matrixTransform(el.getScreenCTM());
        if(document.elementFromPoint(p.x,p.y)?.closest("[data-wire]")===el.parentNode)
          return [p.x,p.y];
      }
      return null;
    });
    assert(spot,"no removable segment on wire "+i);
    await p.mouse.click(...spot);
    assert.equal(await at("[data-wire]").count(),before-1);
  };
  const drag=async (from,to)=>{
    const a=await point(from),d=typeof to==="string"?await point(to):to;
    await p.mouse.move(a.x,a.y); await p.mouse.down();
    await p.mouse.move(d.x,d.y,{steps:8}); await p.mouse.up();
  };
  const expectFeedback=async(re)=>assert.match(await text("feedback"),re);
  const expectFault=async(title,record)=>{
    await at("#alert").waitFor();
    assert.match(await text("alertTitle"),title);
    assert.equal(await at("#power").getAttribute("aria-checked"),"false");
    out.faults.push(await text("alertTitle"));
    if(record) await shot(record);
    await at("#alert [data-close]").click(); await at("#alert").waitFor({state:"hidden"});
    await p.waitForFunction(()=>document.getElementById("lab").dataset.trip==="false");
    assert.equal(await text("stateText"),"配線中");
  };
  const dial=async(id,rate)=>{
    const angle=Number(await at('[data-part="'+id+'"] .instrument').getAttribute("data-angle"));
    assert(Math.abs(angle-(-53+rate*106))<1e-6,"needle "+angle+" vs "+rate);
  };
  try {
    await p.goto(base); await at("#search").fill("電流計 豆電球");
    const link=p.locator('.sim-card a[href*="/meter-lab/"]').first();
    await link.click();
    await p.waitForURL(u=>u.href.startsWith(url)); await at(".lesson-menu").waitFor({state:"attached"});
    assert.match(await text("question"),/豆電球 A を流れる電流/);
    assert.equal(await at("#board [data-part]").count(),2);
    assert.equal(await at("#board [data-wire]").count(),0);
    assert.equal(await at("#task").getAttribute("aria-pressed"),"true");
    assert.equal(await text("cableTip"),"計器を押して配線台に置きます。導線は押すと外れます。");
    assert((await at("#cableTip").boundingBox()).y<(await at("#viewport").boundingBox()).y);
    await shot("start");
    await click("wired");
    out.fromCatalog=true;
    const circuits={
      single: { A:[0,"PL",300,3] },
      series: { A:[0,"PL",120,1.2], B:[1,"AR",120,1.8] },
      parallel:{ A:[1,"JL",300,3], B:[3,"JL",200,3] },
      mixed: { A:[1,"JL",120,1.2], B:[2,"AR",120,1.8], C:[4,"JL",300,3] }
    };
    for(const [layout,bulbs] of Object.entries(circuits)){
      await click(layout);
      for(const [id,[idx,from,amps,volt]] of Object.entries(bulbs)) {
        for(const m of ["M","V"]) {
          await click("reset"); await click("target"+id); await click(m==="M"?"current":"voltage");
          await click("add"+m);
          assert.equal(await at('[data-pin^="'+m+'"]').count(),4);
          assert.deepEqual(await at("#range"+m+" button").allTextContents(),m==="M"?
            ["＋共通","−5A","−500mA","−50mA"]:["＋共通","−300V","−15V","−3V"]);
          if(m==="M"){
            await cut(idx); await join(from,"ML"); await join("M2",id+"L");
          }else{
            await join(id+"L","VL"); await join(id+"R","V3");
          }
          await click("power");
          await expectFeedback(/^正解/);
          const value=await text("read"+m);
          assert.equal(value,m==="M"?amps+" mA":volt+" V");
          await dial(m,m==="M"?amps/500:volt/3);
          assert(await at(".moving").count());
          assert(await at('[data-part="'+id+'"] [data-watts]').evaluate(el=>Number(el.dataset.watts)>0));
          assert(await at("#next").isVisible());
          out.tasks.push([layout,id,m,value]);
          if(layout==="parallel"&&id==="B"&&m==="M") await shot("parallel");
        }
      }
    }
    assert.equal(out.tasks.length,16);
    assert.match(await text("progress"),/^16 \/ 16/);
    await click("next");
    assert.match(await text("question"),/豆電球 A を流れる電流/);

    // The default has the supplied parts, but no wires. Build all the connections
    // with real pointer clicks and independently specified circuit topologies.
    await direct("?values=hide",false);
    out.bare=[];
    const wiring={
      single:["PL AL","AR PR"],
      series:["PL AL","AR BL","BR PR"],
      parallel:["PL JL","JL AL","AR KL","JL BL","BR KL","KL PR"],
      mixed:["PL JL","JL AL","AR BL","BR KL","JL CL","CR KL","KL PR"]
    };
    for(const [layout,bulbs] of Object.entries(circuits)) {
      await click(layout);
      for(const [lamp,[idx,from,amps,volt]] of Object.entries(bulbs)) {
        for(const m of ["M","V"]) {
          await click("reset");await click("target"+lamp);await click(m==="M"?"current":"voltage");
          assert.equal(await at("[data-wire]").count(),0);
          await click("add"+m);
          const poles=wiring[layout].map(edge=>edge.split(" "));
          if(m==="M") poles.splice(idx,1,[from,"ML"],["M2",lamp+"L"]);
          else poles.push(["VL",lamp+"L"],["V3",lamp+"R"]);
          for(const [a,b] of poles) await join(a,b);
          await click("power");await expectFeedback(/^正解/);
          assert.equal(await at(".instrument .scale").count(),3);
          assert.equal(await at(".instrument .lit").count(),0);
          assert.equal(await at(".instrument .tick").count(),3*(m==="M"?51:31));
          await dial(m,m==="M"?amps/500:volt/3);
          assert.equal(await text("read"+m),"測定値は非表示");
          assert.doesNotMatch(await text("guide"),/\d\s*(?:mA|A|V)/);
          out.bare.push([layout,lamp,m]);
        }
      }
    }
    assert.equal(out.bare.length,16);
    await click("next");
    assert.equal(await at("[data-wire]").count(),0);
    await click("hint");await click("addM");await click("hint");await click("hint");
    assert.equal(await at("[data-pin].hint").count(),2);
    await join("PL","ML"); await join("AL","M2");await join("PR","AR");
    await click("power");await expectFeedback(/^正解/);
    await click("wired");assert.equal(await at("[data-wire]").count(),2);
    await click("task");assert.equal(await at("[data-wire]").count(),3);
    await click("power");await expectFeedback(/^正解/);
    await click("showValues");assert.equal(await text("readM"),"300 mA");
    await click("showValues");assert.equal(await text("stateText"),"通電中");
    const wireTone=async t=>{
      const q=at('[data-wire]').filter({has:p.locator("title").filter({hasText:t})});
      return q.first().locator(".jacket").first().getAttribute("stroke");
    };
    const mColors=[await wireTone("電流計 ＋"),await wireTone("電流計 − 500 mA")];
    await at(jack("M1")).click();mColors.push(await wireTone("電流計 − 5 A"));
    await at(jack("M3")).click();mColors.push(await wireTone("電流計 − 50 mA"));
    assert.equal(new Set(mColors).size,4);
    await click("power");await at("#alert").waitFor();
    assert.doesNotMatch(await text("reason"),/300/);
    await at("#alert [data-close]").click();
    await p.waitForFunction(()=>document.getElementById("lab").dataset.trip==="false");
    await at(jack("M2")).click();
    await click("addV");await join("VL","AL");await join("V3","AR");
    const vColors=[await wireTone("電圧計 ＋"),await wireTone("電圧計 − 3 V")];
    await at(pin("V1")).click();vColors.push(await wireTone("電圧計 − 300 V"));
    await at(pin("V2")).click();vColors.push(await wireTone("電圧計 − 15 V"));
    assert.equal(new Set(vColors).size,4);
    out.jacket={mColors,vColors};
    await click("undo");assert.equal(await wireTone("電圧計 − 300 V"),vColors[2]);
    await click("redo");assert.equal(await wireTone("電圧計 − 15 V"),vColors[3]);
    await click("power");await expectFeedback(/^正解/);
    await shot("concealed");

    const chooseRow=n=>at('[data-row="'+n+'"]').click();
    const submit=async s=>{await at("#answer").fill(s);await click("checkAnswer");};
    const unlabeled=async()=>{
      assert.equal(await at("#bigDial .scale").count(),3);
      assert.equal(await at("#bigDial .lit").count(),0);
      assert.equal(await at("#answer").inputValue(),"");
      assert(await at("#answer").isDisabled());
      assert.doesNotMatch(await text("scaleCaption")+await text("scaleNote"),/外側|中央|内側|計算値|正解/);
      assert.equal(await at("#board .lit").count(),0);
      assert.equal(await text("readM"),"測定値は非表示");
      assert.equal(await text("readV"),"測定値は非表示");
      assert.doesNotMatch(await text("guide"),/\d\s*(?:mA|A|V)/);
    };
    await click("lens");await unlabeled();
    await shot("read-live");
    await click("checkAnswer");assert.match(await text("judge"),/先に/);
    await chooseRow(1);
    assert.equal(await text("answerUnit"),"A");
    await submit("3");assert.match(await text("judge"),/もう一度/);
    await chooseRow(2);
    assert.equal(await text("answerUnit"),"mA");
    for(const s of ["","NaN","-1","3e2","30x","<a>","12.3.4"]) {
      await submit(s);assert.match(await text("readReason"),/数字で/);
    }
    await submit("290");assert.match(await text("readReason"),/10 mA/);
    await submit("３００");assert.match(await text("judge"),/正解.*中央.*300 mA/);
    assert.match(await text("readReason"),/10 mA × 30 ＝ 300 mA/);
    assert.equal(await at("#bigDial .lit").getAttribute("data-scale"),"M2");
    await click("newProblem");await unlabeled();
    await click("showV");await unlabeled();
    await chooseRow(2);await submit("3");assert.match(await text("judge"),/正解.*中央.*3 V/);
    assert.match(await text("readReason"),/0.5 V × 6 ＝ 3 V/);
    await at("#scaleView [data-close]").click();
    assert.equal(await text("readV"),"測定値は非表示");
    await click("showValues");await click("lens");
    assert.match(await text("scaleNote"),/300 mA/);
    await click("tryReading");await unlabeled();
    await click("reveal");assert.match(await text("judge"),/答え.*中央.*300 mA/);
    await p.keyboard.press("Escape");
    await at("#scaleView").waitFor({state:"hidden"});
    await p.waitForFunction(()=>document.querySelector("#readM").textContent==="300 mA");
    assert.equal(await text("readV"),"3 V");
    assert.equal(await text("stateText"),"通電中");
    await shot("connected");
    // Moving a part changes only its position. Check both ends of every lead
    // against the occupied post centres rather than comparing screenshots.
    const centres=()=>p.evaluate(()=>Object.fromEntries(Array.from(document.querySelectorAll("#board [data-part]"),
      g=>[g.dataset.part,g.getAttribute("transform")])));
    const locate=(x,y)=>p.evaluate(([x,y])=>{
      const pt=new DOMPoint(x,y).matrixTransform(document.querySelector("#board").getScreenCTM());
      return {x:pt.x,y:pt.y};
    },[x,y]);
    const pathData=()=>at("#board [data-wire] .under").evaluateAll(items=>items.map(el=>el.getAttribute("d")));
    const checkLayout=async()=>{
      assert(await at("#power").getAttribute("aria-checked")==="true");
      assert.equal(await text("readM"),"300 mA");assert.equal(await text("readV"),"3 V");
      await dial("M",.6);await dial("V",.2);
      await expectFeedback(/^正解/);
      assert.equal(await at("[data-wire]").count(),5);
      const issues=await p.evaluate(()=>{
        const groups=Array.from(document.querySelectorAll("[data-part] .selection"));
        const ends=Array.from(document.querySelectorAll("[data-pin]")).map(pin=>{
          const m=pin.transform.baseVal.getItem(0).matrix;return [m.e,m.f];
        });
        const errors=[];
        groups.forEach((r,i)=>{
          const a=r.getBoundingClientRect();
          const {x,y,width,height}=r.getBBox();
          const {e,f}=r.parentElement.transform.baseVal.getItem(0).matrix;
          if(e+x<0||e+x+width>900||f+y<0||f+y+height>504)errors.push("outside");
          for(const s of groups.slice(i+1)){
            const b=s.getBoundingClientRect();
            if(a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top)errors.push("collision");
          }
        });
        for(const path of document.querySelectorAll("[data-wire] .under")){
          for(const length of [0,path.getTotalLength()]){
            const t=path.getPointAtLength(length);
            if(!ends.some(([x,y])=>Math.hypot(t.x-x,t.y-y)<.2))errors.push("detached end");
          }
        }
        return errors;
      });
      assert.deepEqual(issues,[]);
    };
    const move=async(id,x,y)=>{
      const before=await centres(),paths=await pathData();
      await drag("[data-part="+id+"]",await locate(x,y));
      assert.notEqual((await centres())[id],before[id],"part moved: "+id);
      assert.notDeepEqual(await pathData(),paths,"leads followed "+id);
      await checkLayout();
    };
    const sizeButton=s=>'[data-meter-size="'+s+'"]';
    const setSize=async s=>{
      await at(sizeButton(s)).click();
      assert.equal(await at(sizeButton(s)).getAttribute("aria-pressed"),"true");
      for(const id of ["M","V"]) assert.equal(await at("[data-part="+id+"] .instrument").getAttribute("transform"),"scale("+s+")");
      await checkLayout();
    };
    assert.equal(await at(sizeButton(.76)).getAttribute("aria-pressed"),"true");
    const initial=await centres();
    await move("P",305,396);await move("A",496,132);
    await move("M",155,143);await move("V",756,233);
    await shot("moved");
    await at("[data-part=P]").press("ArrowRight");
    const onRight=await centres();
    await click("undo");assert.notEqual((await centres()).P,onRight.P);
    await click("redo");assert.deepEqual(await centres(),onRight);await checkLayout();
    await at("[data-part=A]").press("Delete");await checkLayout();
    await setSize(.64);await shot("small");
    await at("[data-part=V]").click();assert.match(await text("scaleTitle"),/電圧計/);
    await click("closeDial");await at("[data-part=M]").press("Enter");
    assert.match(await text("scaleTitle"),/電流計/);await click("closeDial");
    await setSize(1);await setSize(.76);
    const moved=await centres();await click("arrange");
    assert.deepEqual(await centres(),initial);await checkLayout();
    await click("undo");assert.deepEqual(await centres(),moved);await checkLayout();
    await click("redo");assert.deepEqual(await centres(),initial);await checkLayout();
    out.movement={moved,initial,sizes:[.64,.76,1],live:true};
    await click("practice");await unlabeled();
    await shot("practice");
    const mid=await at("[data-pick-scale=M2]").evaluate(el=>{
      const t=el.getPointAtLength(el.getTotalLength()*.5).matrixTransform(el.getScreenCTM());
      return [t.x,t.y];
    });
    await p.mouse.click(...mid);
    assert.equal(await at("[data-row='2']").getAttribute("aria-pressed"),"true");
    await at("#answer").fill("320");
    await at("#answer").press("Enter");
    assert.match(await text("judge"),/正解.*中央.*320 mA/);
    await shot("answer");
    await click("closeDial");
    assert.equal(await at("[data-wire]").count(),5);
    assert.equal(await text("stateText"),"通電中");
    out.actualReading=true;
    // Read the pointer geometrically. The expected value does not use the UI's answer string.
    out.practice=[];
    await direct("?mode=practice",false);
    for(const id of ["M","V"]) {
      await click("show"+id);
      const limits=id==="M"?[5,500,50]:[300,15,3], marks=id==="M"?50:30;
      for(let i=0;i<3;i++){
        if(i)await click("newProblem");
        await unlabeled();
        const theta=await at("#bigDial .needle").evaluate(el=>parseFloat(el.style.transform.slice(7)));
        const pos=(theta+53)*marks/106;
        assert(Math.abs(pos-Math.round(pos))<.001);
        const caption=await text("scaleCaption");
        const range=Number(caption.match(/端子 (\d+)/)[1]),row=1+limits.indexOf(range);
        const unit=id==="V"?"V":row===1?"A":"mA";
        const v=Number((Math.round(pos)*range/marks).toFixed(3));
        await chooseRow(row);
        assert.equal(await text("answerUnit"),unit);
        await submit(String(v));
        assert.match(await text("judge"),/^正解/);
        assert.equal(await at("#bigDial .lit").getAttribute("data-scale"),id+row);
        out.practice.push([id,row,v,unit]);
      }
    }
    assert.equal(new Set(out.practice.map(([a,b])=>a+b)).size,6);
    await click("closeDial");
    await direct("?circuit=series&values=hide");
    await at("#valueB").selectOption("20");
    await at("#valueP").selectOption("1.5");
    await click("addM");await cut(0);await join("ML","PL");await join("M3","AL");
    await click("power");await expectFeedback(/^正解/);await dial("M",1);
    await click("lens");await chooseRow(3);await submit("50");assert.match(await text("judge"),/正解.*50 mA/);
    await click("closeDial");await at("#valueA").selectOption("15");
    await click("power");await click("lens");
    await chooseRow(3);await submit("43");assert.match(await text("judge"),/段は正解/);
    await submit("42.9");assert.match(await text("judge"),/正解.*約 42.9 mA/);
    assert.match(await text("readReason"),/計算値は 42.857 mA/);
    await click("closeDial");
    out.estimates=true;

    // Direct links, actual needle travel, range changes and fixing faults.
    await direct();
    await click("hint");await expectFeedback(/直列/);
    await click("addM");await cut(0);
    await drag(pin("PL"),pin("ML")); await join("AL","M1");
    await click("power");await dial("M",.06); await expectFeedback(/^正解/);
    out.ranges.push(await text("readM"));
    await click("lens");assert.match(await text("scaleCaption"),/5 A.*外側/);
    await at("#scaleView [data-close]").click();
    await drag(pin("M1"),pin("M2"));
    assert.equal(await at(jack("M2")).getAttribute("data-used"),"true");
    assert.equal(await at(jack("M1")).getAttribute("data-used"),"false");
    assert.equal(await text("stateText"),"配線中");
    await click("power");await dial("M",.6);
    assert.equal(await text("readM"),"300 mA");
    out.ranges.push(await text("readM"));
    await click("lens");assert.match(await text("scaleCaption"),/500 mA.*中央/);
    assert.match(await text("scaleNote"),/最小目盛は 10 mA/);await shot("dial");
    await at("#scaleView [data-close]").click();
    await at(jack("M3")).click();await click("power");
    await dial("M",1.09);
    await expectFault(/振り切れ/,"over");
    await at(pin("M2")).click();await click("power");await expectFeedback(/^正解/);
    out.ranges.push("50 mA overload and recovery");
    await click("reset"); await join("PL","PR");await click("power");
    await expectFault(/ショート/,"short");
    assert(await at(".hot").count());
    await click("undo"); assert.equal(await at("[data-wire]").count(),2);
    await click("redo"); assert.equal(await at("[data-wire]").count(),3);
    await click("reset"); await click("addM"); await join("ML","AL");await join("M1","AR");
    await click("power");await expectFault(/ショート/);
    assert.match(await text("reason"),/電流計/);
    await click("series");await join("AL","AR");await click("power");await expectFault(/豆電球 A がショート/);
    await direct("?circuit=single&measure=voltage");
    await click("addV");await join("VL","AL");await join("V1","AR");await click("power");
    await dial("V",.01);out.ranges.push("300 V");
    await click("lens");assert.match(await text("scaleNote"),/1目盛り未満/);
    await click("tryReading");await unlabeled();await chooseRow(1);await click("reveal");
    assert.match(await text("readReason"),/1目盛り未満/);
    await click("closeDial");await click("lens");
    await click("showM");assert.match(await text("scaleTitle"),/電流計/);
    await click("showV");assert.match(await text("scaleCaption"),/300 V/);
    await at("#scaleView [data-close]").click();
    await at(pin("V2")).click();await click("power");await dial("V",.2);out.ranges.push("15 V");
    await join("V2","V3");await click("power");await dial("V",1);out.ranges.push("3 V");
    await click("lens");assert.match(await text("scaleCaption"),/3 V.*内側/);
    await at("#scaleView [data-close]").click();
    out.lens=true;
    await at("#valueP").selectOption("4.5");await click("power");await expectFault(/振り切れ/);
    await at(jack("V2")).click();await click("power");await expectFeedback(/^正解/);
    await dial("V",.3);
    await click("reset"); await click("addV");await join("VL","AR");await join("V3","AL");
    await click("power");await expectFault(/逆向き/);
    await click("reset");await click("addV");await cut(0);await join("PL","VL");await join("V3","AL");
    await click("power");await expectFeedback(/電流の通り道/);
    await direct("?circuit=parallel&lamp=B");
    await click("addM");await cut(0);await join("PL","ML");await join("M2","JL");await click("power");
    await expectFeedback(/回路全体/);assert.equal(await text("readM"),"500 mA");
    await click("reset");await click("addM");await cut(1);await join("JL","ML");await join("M2","AL");
    await click("power");await expectFeedback(/別の枝/);
    await at("#valueA").selectOption("15");await click("power");await expectFeedback(/別の枝/);
    await click("targetA");await click("power");await expectFeedback(/^正解/);
    await click("motion");assert.equal(await at(".moving").count(),0);
    await click("motion");
    out.wrongBranch=true;

    // No seed parts in free mode. Place by drag, attach both meters.
    await click("free");
    assert.equal(await at("[data-part]").count(),0);
    const rect=await at("#board").boundingBox();
    await drag("#addP",{x:rect.x+rect.width*.5,y:rect.y+rect.height*.8});
    assert.equal(await at("[data-part=P]").count(),1);
    await click("addL");await click("addM");await click("addV");
    const was=await point("[data-part=A]");
    await drag("[data-part=A]",{x:was.x+110,y:was.y+15});
    assert((await point("[data-part=A]")).x>was.x+45);
    await join("PL","ML");await join("M2","AL");await join("AR","PR");
    await join("VL","AL");await join("V3","AR");await click("power");
    assert.equal(await text("readM"),"300 mA");assert.equal(await text("readV"),"3 V");
    await expectFeedback(/回路に電流/); await shot("free");
    await at("#valueA").selectOption("20");
    assert.equal(await text("stateText"),"配線中");
    await click("power");assert.equal(await text("readM"),"150 mA");
    await click("addM");await click("remove");
    assert.equal(await at("[data-part=M]").count(),0);
    assert.equal(await at("[data-wire]").count(),3);
    await click("undo");await click("power");assert.equal(await text("readM"),"150 mA");
    await click("wired"); assert.equal(await at("#parallel").getAttribute("aria-pressed"),"true");
    await click("free");assert.equal(await at("[data-wire]").count(),5);
    out.free=true;

    await click("reset"); await click("power"); await expectFeedback(/電池がありません/);
    await click("addP");await click("addL");await click("addL");await click("addJ");await click("addJ");
    for(const [a,other] of [["PL","JL"],["JL","AL"],["AR","KL"],["JL","BL"],["BR","KL"],["KL","PR"]])
      await join(a,other);
    await click("power");await expectFeedback(/回路に電流/);assert.match(await text("detail"),/500 mA/);
    await click("wiring");
    await at("#wireList button").first().click();
    await at("#portList button").filter({hasText:"電池 ＋"}).click();
    await at("#portList button").filter({hasText:"分岐点 1"}).click();
    assert.equal(await at("#wireList button").count(),6);
    await at("#leads [data-close]").click();
    await click("power");assert.match(await text("detail"),/500 mA/);
    await direct("?circuit=mixed&lamp=C&measure=voltage");
    await click("addV");
    await at(pin("VL")).press("Enter");await at(pin("CL")).press("Enter");
    await at(pin("V3")).press("Space");await at(pin("CR")).press("Enter");
    await click("power");await expectFeedback(/^正解/);
    await click("zoom");assert.equal(await at("#zoom").getAttribute("aria-pressed"),"true");
    await click("zoom");await click("how");await at("#help [data-close]").click();
    // The two outer bays in the mixed circuit must also take the large meters.
    await click("addM");
    for(const size of [.64,1,.76]) {
      await at(sizeButton(size)).click();await click("arrange");
      assert.equal(await at(sizeButton(size)).getAttribute("aria-pressed"),"true");
      assert.equal(await at('.instrument[transform="scale('+size+')"]').count(),2);
      assert.equal(await at("[data-wire]").count(),9);
    }
    out.mixedMeters=true;
    for(const [width,height] of [[1440,900],[1366,768],[1280,720],[1024,768],[960,640],[820,1180],[768,1024],[390,844],[360,800],[320,640]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(100);
      const size=await p.evaluate(()=>{
        const power=document.querySelector("#power").getBoundingClientRect();
        const check=[...document.querySelectorAll("aside button,.toolbar button,.guide button")].filter(el=>
          el.offsetWidth && el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.dataset.jack);
        return {width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,
          bottom:power.bottom, clipped:check, pins:document.querySelectorAll("#board [data-pin^=V]").length};
      });
      out.sizes.push(size);
      assert(size.overflow<=1,JSON.stringify(size));
      assert.deepEqual(size.clipped,[]);
      if(width>=1024) assert(size.bottom<=height,JSON.stringify(size));
    }
    const touch=await b.newPage({hasTouch:true,viewport:{width:820,height:1180},reducedMotion:"reduce"});
    watch(touch);
    await touch.goto(url);
    const tap=sel=>touch.locator(sel).tap();
    await tap("#wired");await tap("#parallel");await tap("#targetB");await tap("#voltage");await tap("#addV");
    await tap(pin("BL"));await tap(jack("VL"));await tap(jack("V3"));await tap(pin("BR"));await tap("#power");
    assert.match(await touch.locator("#feedback").innerText(),/^正解/);
    assert.equal(await touch.locator(".moving").count(),0);
    await tap("#rangeV [data-jack=V2]");await tap("#power");
    assert.equal(await touch.locator("#readV").textContent(),"3 V");
    // A tap or a mouse drag does not exercise the browser's native touch
    // panning threshold. Cross it while keeping the live parallel circuit.
    if(b.browserType().name()==="chromium"){
      const client=await touch.context().newCDPSession(touch);
      const swipe=async(id,dx,dy,cancel=false)=>{
        const part=touch.locator("[data-part="+id+"]");
        await part.scrollIntoViewIfNeeded();
        const before=await part.getAttribute("transform");
        const [x,y,a,d,scroll]=await part.evaluate(g=>{
          const m=g.getScreenCTM();
          return [m.e,m.f,m.a,m.d,window.scrollY];
        });
        const send=(type,k)=>client.send("Input.dispatchTouchEvent",{type,touchPoints:
          k==null?[]:[{x:x+a*dx*k,y:y+d*dy*k,id:1,radiusX:3,radiusY:3}]});
        await send("touchStart",0);
        for(let i=1;i<=6;i++)await send("touchMove",i/6);
        await touch.waitForFunction(([key,old])=>
          document.querySelector("[data-part="+key+"]").getAttribute("transform")!==old,[id,before]);
        await send(cancel?"touchCancel":"touchEnd");
        await touch.waitForFunction(([key,old,revert])=>
          (document.querySelector("[data-part="+key+"]").getAttribute("transform")===old)===revert,
          [id,before,cancel]);
        assert.equal(await touch.evaluate(()=>window.scrollY),scroll);
        assert.equal(await touch.locator("#readV").textContent(),"3 V");
        assert.equal(await touch.locator("#power").getAttribute("aria-checked"),"true");
        assert.equal(await touch.locator("[data-wire]").count(),8);
        assert.equal(await touch.locator("dialog[open]").count(),0);
      };
      await swipe("P",-110,0,true);
      await swipe("P",-110,0);await swipe("B",48,0);await swipe("V",15,75);
      await client.detach();
      await tap("#arrange");
      out.touchDrag=true;
    }
    await tap("#showValues");await tap("#lens");
    await tap("[data-row='2']");await touch.locator("#answer").fill("３．０");await tap("#checkAnswer");
    assert.match(await touch.locator("#judge").innerText(),/正解.*3 V/);
    await tap("#closeDial");assert.equal(await touch.locator("#readV").textContent(),"測定値は非表示");
    await tap(pin("PL"));await tap(pin("PR"));await tap("#power");
    await touch.locator("#alert").waitFor();
    assert.match(await touch.locator("#alertTitle").innerText(),/ショート/);
    await tap("#alert [data-close]");await touch.close();
    out.touch=true;
    await p.setViewportSize({width:1280,height:780});
    await direct("?circuit=__proto__&measure=bad&lamp=%3Csvg%3E&start=no&values=no&mode=no",false);
    assert.equal(await at("#single").getAttribute("aria-pressed"),"true");
    assert.equal(await at("[data-wire]").count(),0);
    assert.equal(await at("#showValues").isChecked(),true);
    assert.equal(await at("#scaleView").isVisible(),false);
    await click("wired");
    await at(pin("AL")).click();await at(pin("AL")).click();
    await join("PL","AL"); assert.equal(await at("[data-wire]").count(),2);
    await expectFeedback(/接続済み/);await click("cancel");
    await click("addM"); await join("M1","M2"); await expectFeedback(/1つ/);
    assert.equal(await at("[data-wire]").count(),2);
    out.rejected=true;
    assert.deepEqual(out.catalogIcons,[],"教材一覧のアイコンを読み込めません");
    assert.deepEqual(out.errors,[]);assert.deepEqual(out.warnings,[]);
    out.pass=true;
    console.log("Meter lab UI OK",out.engine,out.tasks.length,"wired",out.bare.length,"unwired",out.practice.length,
      "ranges",out.faults.length,"fault checks",out.sizes.length,"viewports");
  } finally {
    dump(label+"-meter-lab",out);
    if(!out.pass) {
      console.log("Last step",out.tasks.at(-1),out.faults,await text("feedback").catch(()=>""),out.errors,out.warnings);
      if(process.env.SIM_RESULTS) await shot("interrupted").catch(()=>{});
    }
    await b.close();
  }
}
if (process.argv[2]!=="--model") testUI().catch(e=>{console.error(e);process.exitCode=1;});
