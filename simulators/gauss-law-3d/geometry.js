// Coordinates and distances are in metres. y is the cylinder axis.
// A line is parameterized from its source along the outward normal, even
// for a negative charge. Its field direction (and only that) then reverses.
((root, build) => {
  if (typeof module === "object" && module.exports) module.exports = build(require("../../assets/electrostatics-model.js"));
  else root.GaussSpace = build(root.Electrostatics);
})(globalThis, (model) => {
  "use strict";
  const TAU = 2 * Math.PI, GOLD = Math.PI * (3 - Math.sqrt(5));
  const faces = { point:["sphere"], line:["side","top","bottom"], sheet:["top","bottom","side"] };
  const limits = { r:[10,60,1], density:[-6,6,1], length:[20,100,5], area:[5,50,5] };
  const initial = () => model.initial("gauss-law");
  function sanitize(input) {
    const s = initial();
    if (Object.hasOwn(faces, input.shape)) s.shape = input.shape;
    for (const [key,[min,max,step]] of Object.entries(limits)) {
      if (Number.isFinite(input[key])) s[key] = model.clamp(Math.round(input[key]/step)*step,min,max);
    }
    return s;
  }
  const scale = (v,k) => v.map(x=>x*k);
  const add = (a,b) => a.map((x,i)=>x+b[i]);
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const radial = a => [Math.sin(a),0,Math.cos(a)];
  const up = [0,1,0];
  function camera(yaw,pitch) {
    const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const right=[c,0,-s], above=[-s*sp,cp,-c*sp], eye=[s*cp,sp,c*cp];
    return {right,above,eye,project:p=>[dot(p,right),dot(p,above),dot(p,eye)]};
  }

  // Evaluate E at an arbitrary non-singular position, including a point
  // on a zero-flux face. The field at the idealized source is undefined.
  function field(s,[x,y,z]) {
    const q = s.density * 1e-9;
    if (!q) return [0,0,0];
    if (s.shape==="sheet") return y===0 ? null : [0,Math.sign(y)*q/(2*model.eps),0];
    const line = s.shape==="line";
    const v = [x,line?0:y,z], r = Math.hypot(...v);
    if (!r) return null;
    return scale(v,line ? q/(TAU*model.eps*r*r) : model.k*q/(r*r*r));
  }

  function build(input) {
    const s = sanitize(input), m = model.gauss(s);
    const {shape,density}=s, sign=Math.sign(density), strength=Math.abs(density);
    const radius=shape==="sheet"?Math.sqrt(m.area/Math.PI):m.r;
    const half=shape==="line"?m.length/2:m.r;
    const areas = {sphere:2*TAU*radius**2, side:TAU*radius*2*half, top:Math.PI*radius**2, bottom:Math.PI*radius**2};
    const parts = faces[shape].map(id=>({
      id, area:areas[id], flux:id==="sphere"?m.flux:id==="side"?m.sideFlux:m.faceFlux,
      transverse:id==="sphere"||(id==="side"?shape==="line":shape==="sheet")
    }));
    const rays=[];
    function ray(face, origin, normal, distance) {
      const p=add(origin,scale(normal,distance));
      rays.push({face,origin,p,normal,direction:scale(normal,sign),distance});
    }
    // Use symmetric sample sets. Their count is illustrative; neither the
    // field nor the flux is estimated by counting screen intersections.
    if (strength && shape==="point") {
      const n=4*strength;
      for(let i=0;i<n;i++) {
        const y=(i+.5)/n, d=Math.sqrt(1-y*y), a=GOLD*i-.61;
        const v=[d*Math.sin(a),y,d*Math.cos(a)];
        for(const side of [1,-1]) ray("sphere",[0,0,0],scale(v,side),radius);
      }
    } else if (strength && shape==="line") {
      const rings=Math.max(2,Math.round(m.length*6));
      const around=4+2*strength;
      for(let j=0;j<rings;j++) {
        const y=(2*(j+.5)/rings-1)*half;
        for(let i=0;i<around;i++) ray("side",[0,y,0],radial(TAU*(i+.38)/around),radius);
      }
    } else if (strength) {
      const n=Math.max(3,Math.round(m.area*strength*15));
      for(let i=0;i<n;i++) {
        // A centred 3x3 sample for the introductory example. Use an
        // equal-area spiral for other counts without changing the field.
        const origin=n===9 ? [(i%3-1)*radius*.58,0,(Math.floor(i/3)-1)*radius*.58] :
          scale(radial(GOLD*i+.21),radius*Math.sqrt(i/n));
        ray("top",origin,up,half);
        ray("bottom",origin,scale(up,-1),half);
      }
    }
    // Outside examples have no point on the closed surface. Do not give
    // them a crossing, a marker, a face or a term in the flux calculation.
    const outside=[];
    if(strength&&shape==="line"){
      for(const y of [-1,1]) for(let i=0;i<6;i++)
        outside.push({origin:[0,y*(half+radius*.40),0],out:radial(TAU*(i+.37)/6),distance:radius});
    } else if(strength&&shape==="sheet"){
      for(const x of [-1,1]) for(const z of [-1,1]) for(const y of [-1,1]){
        for(const [a,b] of [[1.09,.52],[.52,1.09]])
          outside.push({origin:[a*x*radius,0,b*z*radius],out:scale(up,y),distance:half});
      }
    }
    return {s, m, radius, half, parts, rays, sign, outside};
  }

  // Samples for tangency are on the open part of a face, never on a rim,
  // on the charge line, or on the sheet itself.
  function probe(space, face, index=0) {
    const {s,parts,rays,radius:R,half:h}=space;
    const part=parts.find(a=>a.id===face)||parts[0];
    const hits=rays.filter(a=>a.face===part.id);
    let p,normal,hit=null;
    if (hits.length) {
      hit=hits[((index%hits.length)+hits.length)%hits.length];
      ({p,normal}=hit);
    } else if (part.id==="top"||part.id==="bottom") {
      normal=scale(up,part.id==="top"?1:-1);
      p=add(scale(radial(1.23),.63*R),scale(normal,h));
    } else {
      normal=radial(1.23);
      p=add(scale(normal,R),[0,part.id==="side"?.46*h:0,0]);
    }
    const E=field(s,p);
    return {p,normal,hit,part,E,count:hits.length,normalE:dot(E,normal)};
  }
  // Position is a viewing aid, not a time coordinate. 50 is the exact
  // intersection. The control always advances in the field direction.
  function extension(space) { return .084+.19*space.m.r; }
  function trace(space,ray,position) {
    const u=space.sign*(model.clamp(position,0,100)-50)/50;
    const offset=u*(u<0?.68*ray.distance:extension(space)*.87);
    return {point:add(ray.p,scale(ray.normal,offset)),offset};
  }
  return {initial,limits,build,field,probe,extension,trace,scale,add,dot,radial,camera};
});
