// Run from the checkout with Node. No DOM or remote libraries are needed for the numerical tests.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../simulators/experiments');
const sandbox={console,window:null};sandbox.window=sandbox;vm.createContext(sandbox);
for(const name of ['catalog','physics','exercise','draw','mechanics','thermal','waves','electric','atoms']){
  vm.runInContext(fs.readFileSync(path.join(root,name+'.js'),'utf8'),sandbox,{filename:name+'.js'});
}
const {Lab,Experiments}=sandbox;
function init(id,patch={},t){
  const def=Lab.defs[id],s=Object.assign(Lab.setup(def),patch);
  const u={s,data:{},run:1,playing:false,t:t??def.start??0,cam:{yaw:def.yaw??-.57,pitch:def.pitch??.4},toast(){},render(){},newRun(){u.run++},at(v){u.t=v},record(){},play(){u.playing=true},set(p,v){Object.assign(s,p);if(v!=null)u.t=typeof v==='function'?v(s,u):v}};
  def.init?.(s,u);def.adjust?.(s,null,u);
  u.duration=typeof def.len==='function'?def.len(s,u.t,u):def.len||1;
  u.t=Math.min(u.duration,u.t);
  return {s,u,def}
}
function at(id,patch={},t){const {s,u,def}=init(id,patch,t);return def.run(s,u.t,u)}
function check(id,draw){
  const def=Lab.defs[id],patches=[{}];assert(def,'未登録 '+id);
  const seen=new Set();
  def.controls.forEach(c=>{
    if(c.key){assert(!seen.has(c.key),id+' duplicate '+c.key);seen.add(c.key)}
    if(c.type==='range'){
      assert(c.init>=c.lo&&c.init<=c.hi&&c.step>0,id+' '+c.name);
      patches.push({[c.key]:c.lo},{[c.key]:c.hi})
    }else if(c.type==='choice')c.options.forEach((_,i)=>patches.push({[c.key]:i}))
  });
  for(const [name,p] of def.presets||[])if(typeof p==='object'){
    for(const [k,v] of Object.entries(p)){
      const c=def.controls.find(x=>x.key===k);assert(c,id+' '+name+' '+k);
      assert(c.type==='range'?v>=c.lo&&v<=c.hi:Number.isInteger(v)&&v>=0&&v<c.options.length,id+' '+name+' '+k+' '+v)
    }
    patches.push(p)
  }
  let n=0;
  for(const p of patches){
    const {s,u}=init(id,p);
    assert(Number.isFinite(u.duration)&&u.duration>0,id+' duration');
    for(const t of def.len?[0,u.t,.33*u.duration,.71*u.duration,u.duration]:[0]){
      u.t=t;const m=def.run(s,t,u);u.model=m;
      assert(m.v?.length>=2&&m.v.length<=4&&m.draw,id+' values');
      for(const [key,v] of [...m.v,...(m.extra||[])]){
        if(typeof v==='number')assert(Number.isFinite(v),id+' '+JSON.stringify(p)+' '+t+' '+key+' '+v)
      }
      if(draw)draw(id,m,t,s,u,def,p);
      n++;
    }
  }
  return n
}
module.exports={Lab,Experiments,at,init,check};
if(require.main===module){
 const ids=process.argv.length>2?Object.keys(Lab.defs).filter(x=>new RegExp(process.argv[2]).test(x)):Experiments.map(x=>x.id);
 assert(ids.length);console.log(ids.length,'models /',ids.reduce((n,id)=>n+check(id),0),'states');
}
