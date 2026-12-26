// Verify that each active control can change the actual drawing at a fixed time.
// Text and any DOM updates are excluded. This complements the browser pixel tests.
'use strict';
const {Lab,Experiments,init}=require('./models.cjs');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const ids=Experiments.map(x=>x.id).filter(x=>new RegExp(process.argv[2]||'').test(x));
function fingerprint(id,patch,t,flags={}){
  const {def,s,u}=init(id,patch,t),m=def.run(s,u.t,u);
  u.model=m;
  const calls=[],g={addColorStop(...a){op('stop',...a)}};
  function op(fn,...a){
    for(const x of a)if(typeof x==='number'&&!Number.isFinite(x))throw Error([id,JSON.stringify(patch),u.t,fn,x].join('/'));
    calls.push(fn,...a)
  }
  const ctx=new Proxy({globalAlpha:1,
    fillText(){},strokeText(){},measureText(t){return {width:12*String(t).length}},
    createLinearGradient(...a){op('grad',...a);return g},
    createRadialGradient(...a){op('radial',...a);return g}
  },{
    get:(o,k)=>k in o?o[k]:(o[k]=(...a)=>op(k,...a)),
    set:(o,k,v)=>{
      if(!['font','textAlign','textBaseline'].includes(k))op(k,v);o[k]=v;return true
    }
  });
  const d=new Lab.Draw(ctx,{trace:true,vectors:true,camera:u.cam,showTicks:!!def.showTicks,...flags});
  // Keep label rectangles fixed so a text-length change is not counted as a diagram change.
  ctx.measureText=()=>({width:120});
  d.text=()=>{};d.scaleText=()=>{};
  m.draw(d,u);
  return {sig:createHash('sha256').update(JSON.stringify(calls)).digest('hex'),t:u.t,duration:u.duration}
}
const inactive=[],advanced=[],switches=[];
let controls=0,passes=0,flags=0;
for(const id of ids){
  const def=Lab.defs[id],all=def.controls.filter(x=>x.key);
  const cases=[{},...(def.presets||[]).map(x=>x[1]).filter(x=>typeof x==='object')];
  for(const c of all)if(c.type==='choice')c.options.forEach((_,i)=>cases.push({[c.key]:i}));
  for(const c of all){
    controls++;let visible=false;
    const vals=c.type==='choice'?c.options.map((_,i)=>i):[c.lo,c.hi,c.init];
    for(const patch of cases){
      const {s,u}=init(id,patch);if(def.disable?.(s,c.key,u))continue;
      const times=def.len?[u.t,0,u.duration*.43,u.duration*.84]:[0];
      for(const t of times){
        const group=vals.map(v=>({...patch,[c.key]:v}));
        const fixed=Math.min(t,...group.map(x=>init(id,x).u.duration));
        const a=group.map(x=>fingerprint(id,x,fixed).sig);
        if(new Set(a).size>1){
          if(patch!==cases[0]||t!==times[0])advanced.push(id+'/'+c.key);
          visible=true;break;
        }
      }
      if(visible)break;
    }
    if(!visible)inactive.push([id,c.key,c.name]);else passes++
  }
  for(const name of ['trace','vec'])if(def[name]){
    flags++;const option=name==='vec'?'vectors':name;
    const changed=cases.some(p=>{
      const {u}=init(id,p);
      return [u.t,.08*u.duration,.46*u.duration,.65*u.duration].some(t=>fingerprint(id,p,t).sig!==fingerprint(id,p,t,{[option]:false}).sig);
    });
    if(!changed)switches.push([id,name])
  }
}
console.log({models:ids.length,controls,passes,advanced,inactive,flags,switches});
assert(ids.length>0&&inactive.length===0&&switches.length===0,'Inspect remaining controls and display toggles');
