// Combined limits and deterministic random settings, including stop/seek/restart.
'use strict';
const {init,Lab,Experiments}=require('./models.cjs'),assert=require('node:assert/strict');
let states=0,n=0;
const failures=new Map(),outside=new Map(),schemas=new Set();
const noop=()=>{};
const ctx=new Proxy({globalAlpha:1,measureText:t=>({width:String(t).length*13}),
  createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},
  {get(o,k){return k in o?o[k]:(o[k]=(...args)=>{
    if(args.some(x=>typeof x==='number'&&!Number.isFinite(x)))throw Error(k+' nonfinite')
  })}});
const sample=new RegExp(process.argv[2]||'');
const rand=Lab.random(157213);
for(const {id,three} of Experiments){
 if(!sample.test(id))continue;
 let header=null;
 const def=Lab.defs[id],controls=def.controls.filter(x=>x.key);
 for(let pass=0;pass<18;pass++){
   const p={};n++;
   for(const c of controls){
     const choice=c.type==='choice';
     const k=pass<2?pass:pass<6?+(rand()<.5):rand();
     p[c.key]=choice?Math.round(k*(c.options.length-1)):+(c.lo+c.step*Math.round((c.hi-c.lo)*k/c.step)).toPrecision(12)
   }
   let moment;
   try{
     const {s,u}=init(id,p);
     assert(u.duration>0&&Number.isFinite(u.duration),'time range');
     for(const f of def.len?[0,.31,1,.78,.03]:[0]){
       states++;moment=u.t=f*u.duration;
       u.model=def.run(s,u.t,u);
       const m=u.model,cols=m.v.concat(m.extra||[]);
       for(const [name,v] of cols){
         assert(v!==undefined&&v!==null&&!(typeof v==='number'&&!Number.isFinite(v)),name+' = '+v)
       }
       const schema=JSON.stringify(cols.map(([name,,unit])=>[name,unit||'']));
       if(header==null)header=schema;else if(header!==schema)schemas.add(id);
       const ask=m.v[def.task[1]][1];
       assert(Number.isFinite(ask)||(id==='E19'&&(s.x===0||s.x===100))||(id==='A15'&&!u.t)||(id==='W14'&&s.p===1&&s.a===s.f&&ask==='無限遠'),'problem missing');
       assert(!/NaN|undefined|Infinity|null/.test(m.status+' '+Lab.exercise.explain(id,m,s).join(' ')),'display');
       if(three&&pass>2)u.cam={yaw:rand()*Math.PI*2,pitch:Math.PI*(rand()-.5)};
       const d=new Lab.Draw(ctx,{camera:u.cam,trace:true,vectors:true,showTicks:!!def.showTicks});
       m.draw(d,u);
       for(const h of d.hits){
         const x=h.x+(h.w||0)/2,y=h.y+(h.h||0)/2;
         if(!(x>=0&&x<=900&&y>=0&&y<=486)&&!outside.has(id))outside.set(id,{id,s,t:u.t,x,y});
       }
     }
   }catch(e){if(!failures.has(id))failures.set(id,{id,p,moment,message:e.message,stack:e.stack?.split('\n')[1]})}
 }
}
console.log(JSON.stringify({settings:n,states,failures:[...failures.values()],outside:[...outside.values()],schemas:[...schemas]}));
assert(n>0&&!failures.size&&!outside.size&&!schemas.size);
