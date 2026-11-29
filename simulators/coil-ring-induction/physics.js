(() => {
  "use strict";
  const F=window.RingField, dt=1/60, speed=.85, resistance=.32, inductance=.16;
  const presets=["通電を始める","電流を止める","リングを近づける","リングを遠ざける","中心から外側へ","移動して途中で止める","通電しながら近づける","外側から中心へ戻す"];
  function create(){
    const pos=[0,0,0];
    return {pos,goal:[...pos],vel:[0,0,0],i1:0,i2:0,time:0,flux:0,rate:0,emf:0,unit:F.unitFlux(pos),set:1,rampTime:1.5,ramp:null,on:false,contact:false,queue:[],history:[[0,0,0,0,0,0]],ticks:0};
  }
  function drive(s,on){
    s.on=on;s.ramp={start:s.i1,end:on?s.set:0,t:0,duration:s.rampTime};
  }
  function move(s,p){s.goal=p.map(v=>Math.max(-2,Math.min(2,v)));s.contact=false;}
  function halt(s){s.goal=[...s.pos];s.vel=[0,0,0];}
  function tick(s){
    s.time+=dt;s.ticks++;
    while(s.queue.length && s.queue[0].at<=s.time+1e-9)s.queue.shift().run(s);
    if(s.ramp){
      const r=s.ramp;r.t=Math.min(r.duration,r.t+dt);
      s.i1=r.start+(r.end-r.start)*r.t/r.duration;if(r.t>=r.duration){s.i1=r.end;s.ramp=null;}
    }
    const delta=s.goal.map((v,i)=>v-s.pos[i]),d=Math.hypot(...delta);
    s.vel=[0,0,0];
    if(d>1e-8){
      const f=Math.min(1,speed*dt/d),next=s.pos.map((v,i)=>v+f*delta[i]);
      if(F.clearance(next)<.055){s.contact=true;halt(s);}
      else{s.vel=delta.map(v=>v*f/dt);s.pos=next;s.unit=F.unitFlux(next);}
    }
    const flux=s.i1*s.unit;s.rate=(flux-s.flux)/dt;s.flux=flux;s.emf=-s.rate;
    // Exact update for piecewise-constant emf on each fixed simulation step.
    const decay=Math.exp(-dt*resistance/inductance);
    s.i2=s.i2*decay+s.emf/resistance*(1-decay);
    if(!s.emf && Math.abs(s.i2)<1e-7)s.i2=0;
    if(s.ticks%3===0){s.history.push([s.time,s.i1,s.flux,s.rate,s.emf,s.i2]);if(s.history.length>401)s.history.shift();}
  }
  function preset(k,settings){
    const s=create();s.set=settings.set;s.rampTime=settings.rampTime;
    if([2,5,6].includes(k))s.pos=[0,1.35,0];
    if(k===7)s.pos=[1.65,0,0];
    s.goal=[...s.pos];s.unit=F.unitFlux(s.pos);
    if(k!==0&&k!==6){s.on=true;s.i1=s.set;}
    s.flux=s.i1*s.unit;s.history=[[0,s.i1,s.flux,0,0,0]];
    if(k===0||k===6)drive(s,true);
    if(k===1)drive(s,false);
    if(k===2||k===5||k===6)move(s,[0,0,0]);
    if(k===3)move(s,[0,1.35,0]);
    if(k===4){move(s,[0,.32,0]);s.queue=[{at:.5,run:q=>move(q,[1.65,.32,0])},{at:2.6,run:q=>move(q,[1.65,0,0])}];}
    if(k===7){move(s,[1.65,.32,0]);s.queue=[{at:.5,run:q=>move(q,[0,.32,0])},{at:2.6,run:q=>move(q,[0,0,0])}];}
    if(k===5)s.queue=[{at:.95,run:halt}];
    return s;
  }
  window.RingPhysics={create,drive,move,halt,tick,preset,presets,dt,resistance,inductance};
})();
