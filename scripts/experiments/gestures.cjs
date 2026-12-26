// Replay every on-diagram handle on a real canvas. Touch uses Chromium's browser input;
// the WebKit pass intentionally checks the pointer path without claiming a physical iPad.
'use strict';
const {browser,assert,labPage,json}=require('./runner.cjs');
const {Lab,Experiments}=require('./models.cjs');
const ids=Experiments.filter(x=>Lab.defs[x.id].hint&&new RegExp(process.env.SAMPLE||'').test(x.id)).map(x=>x.id);
const touch=!!process.env.TOUCH;
function map(){
  const r=document.querySelector('#scene').getBoundingClientRect(),k=Math.min(r.width/900,r.height/486);
  const shape=Bench.d.hits.map(({x,y,w,h,r})=>[x+(w||0)/2,y+(h||0)/2,!!r]);
  return {r:{x:r.left+r.width/2,y:r.top+r.height/2,k},shape,params:JSON.stringify(Bench.s)}
}
browser(async({page,errors})=>{
  const p=await page(...(touch?[1024,768,{hasTouch:true}]:[1360,850,{}]));
  const finger=touch?await p.context().newCDPSession(p):null;
  const failures=[],rows=[];
  async function drag(x,y,X,Y){
    if(finger){
      const event=(type,touchPoints)=>finger.send('Input.dispatchTouchEvent',{type,touchPoints});
      await event('touchStart',[{x,y}]);
      for(let k=1;k<=3;k++)await event('touchMove',[{x:x+(X-x)*k/3,y:y+(Y-y)*k/3}]);
      await event('touchEnd',[]);
    }else{
      await p.mouse.move(x,y);await p.mouse.down();
      await p.mouse.move(X,Y,{steps:3});await p.mouse.up();
    }
    await p.evaluate(()=>new Promise(fn=>requestAnimationFrame(fn)));
  }
  for(const id of ids){
    await p.goto(labPage(id));await p.waitForFunction(()=>window.Bench?.d);
    const init=await p.evaluate(map),{x,y,k}=init.r;
    assert(init.shape.length,id);
    for(const [j,[a,b,round]] of init.shape.entries()){
      const start=[x+k*(a-450),y+k*(b-243)];
      let result;
      for(const [dx,dy] of [[49,34],[-62,-43],[32,-65],[0,83]]){
        await p.evaluate(()=>document.getElementById('reset').click());
        const end=[x+k*(Math.min(875,Math.max(30,a+dx))-450),y+k*(Math.min(462,Math.max(15,b+dy))-243)];
        await drag(...start,...end);
        const now=await p.evaluate(map);
        if(now.params!==init.params){
          result=Object.keys(JSON.parse(now.params)).filter(k=>JSON.parse(now.params)[k]!==JSON.parse(init.params)[k]);break
        }
      }
      rows.push({id,j,kind:round?'point':'zone',changed:result});
      if(!result)failures.push({id,j,start,a,b});
    }
  }
  json('gestures',{touch,ids,rows,failures,errors});
  console.log('Input',touch?'touch':'mouse',ids.length,'labs',rows.length,'targets',failures);
  assert(!failures.length);
}).catch(e=>{console.error(e);process.exitCode=1});
