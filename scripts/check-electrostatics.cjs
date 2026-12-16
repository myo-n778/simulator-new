// Run with node scripts/check-electrostatics.cjs. No browser or network required.
"use strict";
const assert=require("node:assert/strict");
const M=require("../assets/electrostatics-model.js");
const scopeId="leaf-electroscope", capId="parallel-plate-capacitor";
let checks=0;
function near(value,expected,absolute=1e-18) {
  ++checks;
  assert(Number.isFinite(value) && Math.abs(value-expected)<=Math.max(absolute,Math.abs(expected)*1e-9),
    value+" != "+expected);
}
const e0=8.8541878128e-12, k=8.9875517923e9;
function forces(){
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)for(const r of [10,20,30,60]){
    const m=M.coulomb({a,b,r});
    near(m.left,-m.right);
    near(m.right,k*a*b*1e-14/r**2);
    near(m.force,Math.abs(m.left));
    near(m.force,4*M.coulomb({a,b,r:2*r}).force);
    near(m.right,-M.coulomb({a:-a,b,r}).right);
  }
}
function fields(){
  const s=M.initial("electric-field-lines");
  for(const a of [-4,0,4])for(const b of [-4,0,4]){
    const m=M.field({...s,x:0,y:0,a,b});
    near(m.ex,k*(a-b)*1e-9/.04);
    near(m.ey,0);
    for(const [x,y] of [[-40,-23],[-20,0],[20,0],[15,12],[40,23]]) {
      const m=M.field({a,b,x,y,test:1}),n=M.field({a,b,x,y,test:-1});
      if(!y&&(x===-20&&a||x===20&&b)){assert(m.singular);continue;}
      near(m.ex,n.ex);near(m.fy,-n.fy);near(m.fx,-n.fx);
      const E=Math.hypot(m.ex,m.ey);
      near(m.E,E);near(m.F,E*1e-9);
    }
  }
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++) {
    const lines=M.fieldLines({a,b});
    assert.equal(!!lines.length,Boolean(a||b));
    // Check E·dl at segment midpoints, including paths traced backwards
    // from a negative charge and the vicinity of a saddle.
    for(const p of lines)for(let j=1;j<p.length;j++){
      const [x1,y1]=p[j-1],[x2,y2]=p[j];
      const f=M.field({a,b,x:(x1+x2)/2,y:(y1+y2)/2,test:1});
      const projection=f.ex*(x2-x1)+f.ey*(y2-y1);
      assert(projection>0,JSON.stringify({a,b,x1,x2,y1,y2,projection}));
      checks++;
    }
  }
}
function flux(){
  for(const shape of ["point","line","sheet"])for(let d=-6;d<=6;d++)
    for(const r of [10,20,30,60]){
      const s={...M.initial("gauss-law"),shape,density:d,r},a=M.gauss(s);
      const q=d*1e-9;
      near(a.normal,shape==="point"?k*q/(r/100)**2:shape==="line"?q/(2*Math.PI*e0*r/100):q/(2*e0));
      near(a.enclosed,shape==="point"?q:shape==="line"?q*.5:q*.2);
      near(a.flux,a.enclosed/e0);
      if(shape!=="point")near(a.sideFlux+2*a.faceFlux,a.flux);
      const b=M.gauss({...s,r:r*2});
      near(b.flux,a.flux);
      near(b.E,a.E/({point:4,line:2,sheet:1})[shape]);
      const c=M.gauss({...s,length:100,area:40});
      near(c.E,a.E);
      near(c.flux,a.flux*(shape==="point"?1:2));
    }
}
function work(){
  for(const a of [10,15,40])for(const b of [10,15,40])for(const source of [-4,0,4])
    for(const test of [-3,0,3])for(const path of ["arc","line"]){
      const s={a,b,path,source,test};
      const start=M.potential({...s,position:0}),final=M.potential({...s,position:100});
      near(start.partialWork,0);
      near(final.partialWork,final.work);
      near(final.work,-final.change);near(final.external,final.change);
      near(final.work,k*test*source*1e-16*(1/a-1/b));
      near(final.va,M.potential({...s,test:-test,position:100}).va);
      if(a===b&&path==="arc")for(const position of [10,33,50,77,95]){
        near(M.potential({...s,position}).up,start.ua);
      }
      // Integrate the force along the path independently of q delta V.
      let w=0, [x,y]=M.route(s,0);
      const subdivisions=10000;
      for(let i=1;i<=subdivisions;i++){
        const [u,v]=M.route(s,i/subdivisions),mx=(x+u)*.5,my=(y+v)*.5;
        w+=k*source*test*1e-18*(mx*(u-x)+my*(v-y))/Math.hypot(mx,my)**3;
        x=u;y=v;
      }
      near(w,final.work,7e-12);
    }
}
function capacitor(){
  const initial=M.initial(capId);
  for(const area of [20,100,200])for(const er of [1,3,5])for(const supply of [0,6,12]){
    const s={...initial,area,er,supply}, a=M.capacitor(s);
    near(a.C,e0*er*area*1e-4/.004,1e-22);near(a.Q,supply*a.C,1e-21);
    near(a.E,supply/.004);near(a.U,a.C*supply**2/2);
    const connected=M.capacitor(M.update(capId,s,{gap:8}));
    near(connected.V,supply);near(connected.Q,a.Q/2);near(connected.E,a.E/2);
    const held=M.update(capId,s,{connected:false});
    for(const gap of [1,4,8,10]){
      const n=M.update(capId,held,{gap});
      const m=M.capacitor(n);
      near(m.Q,a.Q);near(m.E,a.E);near(m.V,supply*gap/4);
      near(m.U,a.U*gap/4);
      const withSlab=M.capacitor(M.update(capId,n,{er:5}));
      near(withSlab.Q,a.Q);near(withSlab.E,a.E*er/5);
      const empty=M.update(capId,n,{discharge:true});
      near(M.capacitor(empty).Q,0);assert(!empty.connected);
      near(M.capacitor(M.update(capId,empty,{connected:true})).V,supply);
    }
  }
}
function electroscope(){
  for(const rod of [-1,1])for(const nearLevel of [10,50,100]){
    let s={...M.initial(scopeId),rod};
    const step=changes=>{
      const prev=s; s=M.update(scopeId,s,changes);
      const old=M.scope(prev), m=M.scope(s), flow=M.transfers(prev,s);
      near(m.total,m.top+2*m.each,1e-14);
      near(m.total-old.total,-flow.inward);
      near(m.top-old.top,-flow.up-flow.inward,1e-14);
      if(!s.ground)near(m.total,old.total);
      if(s.ground)near(m.angle,0);
      return {m,flow};
    };
    const first=step({near:nearLevel});
    assert(first.m.angle>0);near(first.m.total,0);
    assert(first.m.top*rod<0&&first.m.leaves*rod>0&&first.flow.up*rod>0);
    near(step({near:0}).m.angle,0);
    step({near:nearLevel});
    const ground=step({ground:true});
    assert(ground.m.total*rod<0&&ground.flow.inward*rod>0);
    near(step({ground:false}).m.angle,0);
    const isolated=step({near:0});
    near(isolated.m.total,ground.m.total);
    assert(isolated.m.leaves*rod<0&&isolated.m.angle>0);
    near(step({ground:true}).m.total,0);
    step({ground:false});
    step({near:nearLevel});step({ground:true});
    const reverse=step({near:0});
    near(reverse.m.total,0);assert(reverse.flow.inward*rod<0);
    near(step({ground:false}).m.angle,0);
  }
}
for(const f of [forces,fields,flux,work,capacitor,electroscope]){
  const n=checks; f();console.log(f.name,checks-n,"numerical checks");
}
