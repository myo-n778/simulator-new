// No browser or external modules required.
"use strict";
const assert=require("node:assert/strict");
const {build,camera,probe,field,dot,scale,add,trace}=require("../simulators/gauss-law-3d/geometry.js");
const eps=8.8541878128e-12, tau=2*Math.PI;
const close=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<1e-9*Math.max(1,Math.abs(y)),x+" ≠ "+y);
const norm=v=>Math.hypot(...v);
let states=0, lines=0, patches=0, cameras=0;
for(const shape of ["point","line","sheet"]) {
  const point=shape==="point", line=shape==="line";
  for(let density=-6;density<=6;density++) for(let r=10;r<=60;r++) for(const [length,area] of [[20,5],[50,20],[100,50]]) {
    const s={shape,density,r,length,area},g=build(s),d=r*.01;
    const q=density*1e-9, enclosed=point?q:line?q*length/100:q*area/100;
    const E=Math.abs(q)/eps/(point?2*tau*d*d:line?tau*d:2);
    close(g.m.E,E); close(g.m.flux,enclosed/eps);close(g.m.enclosed*1e9,enclosed*1e9);
    let integral=0;
    for(const part of g.parts) {
      const a=probe(g,part.id);
      const active=point||(line ? part.id==="side" : part.id!=="side");
      assert.equal(part.transverse,active);
      close(norm(a.normal),1);close(a.normalE,active?Math.sign(q)*E:0);
      close(part.flux,a.normalE*part.area);
      if(!active && density) assert.ok(norm(a.E)>0);
      if(!active) assert.equal(a.hit,null);
      if(density && active) assert.ok(a.count>0 && a.hit);
      integral+=a.normalE*part.area;
      patches++;
    }
    close(integral,enclosed/eps);
    assert.equal(g.rays.length===0,density===0);
    assert.equal(g.outside.length===0,point||density===0);
    for(const {origin,out,distance} of g.outside) {
      if(line)assert(Math.abs(origin[1])>g.half && out[1]===0);
      else assert(Math.hypot(origin[0],origin[2])>g.radius && Math.abs(out[1])===1);
      const e=field(s,add(origin,scale(out,distance)));
      close(dot(e,out),Math.sign(q)*norm(e));
    }
    for(const ray of g.rays) {
      const [x,y,z]=ray.p;
      if(point) {close(norm(ray.p),d);assert.equal(ray.face,"sphere");}
      else if(line) {
        close(Math.hypot(x,z),d);assert.ok(Math.abs(y)<length/200);
        close(Math.hypot(ray.origin[0],ray.origin[2]),0);
        assert.equal(ray.face,"side");
      } else {
        assert.ok(Math.PI*(x*x+z*z)<area/100);
        close(Math.abs(y),d);close(ray.origin[1],0);
        assert.equal(ray.face,y>0?"top":"bottom");
      }
      close(norm(ray.direction),1);
      // Opposite points on one field line on either side of the surface.
      for(const t of [.8,1,1.2]) {
        const p=add(ray.origin,scale(ray.normal,t*d)), v=field(s,p);
        close(dot(v,ray.direction),E/(point?t*t:line?t:1));
        close(dot(v,ray.direction),norm(v));
      }
      const start=trace(g,ray,0),mid=trace(g,ray,50),end=trace(g,ray,100);
      assert.ok(start.offset*end.offset<0);
      close(norm(add(mid.point,scale(ray.p,-1))),0);
      assert.ok(dot(add(end.point,scale(start.point,-1)),ray.direction)>0);
      lines++;
    }
    states++;
  }
  for(const r of [10,17,20,30]) for(const density of [-3,3]) {
    const a=build({shape,r,density}),b=build({shape,r:r*2,density});
    close(a.m.flux,b.m.flux);close(a.m.E/b.m.E,point?4:line?2:1);
    assert.equal(a.rays.length,b.rays.length);
    assert.equal(field(a.s,[0,0,0]),null);
  }
}
for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
  const {right,above,eye,project}=camera(i*Math.PI/12,j*Math.PI/24);
  for(const axis of [right,above,eye]) close(norm(axis),1);
  close(dot(right,above),0);close(dot(right,eye),0);close(dot(eye,above),0);
  const v=[.023,.4,-.5];close(norm(v),norm(project(v)));
  const [u,w,z]=project(v);
  close(norm(add(add(add(scale(right,u),scale(above,w)),scale(eye,z)),scale(v,-1))),0);
  cameras++;
}
assert.deepEqual(build({shape:"constructor",density:Infinity,area:NaN,r:-5,length:500}).s,
  {shape:"point",density:3,r:10,length:100,area:20});
console.log(JSON.stringify({states,lines,patches,cameras}));
