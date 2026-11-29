/* Right-handed world: the positive loop runs (a cos θ, 0, −a sin θ).
   B at the origin of the unit loop for unit current is the field unit. */
(() => {
  "use strict";
  const TAU = 2*Math.PI, radius = .23, core = .014;
  const cosines = Array.from({length:192},(_,j)=>Math.cos(TAU*(j+.5)/192));
  function quadrature(r,y) {
    let radial=0, axial=0;
    for(const c of cosines){
      const d2=1+r*r+y*y-2*r*c+core*core, w=1/(d2*Math.sqrt(d2));
      radial+=y*c*w; axial+=(1-r*c)*w;
    }
    const norm=(1+core*core)**1.5/cosines.length;
    return [radial*norm,axial*norm];
  }
  // Rotational symmetry and scale invariance allow both loops to share this table.
  const grid=[];
  for(let i=0;i<=160;i++)grid.push(i/80);
  for(let i=1;i<=96;i++)grid.push(2+i/16);
  for(let i=1;i<=48;i++)grid.push(8+i*.75);
  const n=grid.length, table=new Float64Array(2*n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=2*(j*n+i),b=quadrature(grid[i],grid[j]);table[k]=b[0];table[k+1]=b[1];
  }
  function index(v){return v<2?Math.floor(v*80):v<8?160+Math.floor((v-2)*16):Math.min(n-2,256+Math.floor((v-8)/.75));}
  function cylindrical(r,y){
    const h=Math.abs(y);
    if(r>=44||h>=44)return quadrature(r,y);
    const i=index(r),j=index(h),u=(r-grid[i])/(grid[i+1]-grid[i]),v=(h-grid[j])/(grid[j+1]-grid[j]);
    const k=2*(j*n+i),m=k+2*n;
    const lerp=c=>(1-v)*((1-u)*table[k+c]+u*table[k+2+c])+v*((1-u)*table[m+c]+u*table[m+2+c]);
    return [Math.sign(y)*lerp(0),lerp(1)];
  }
  function loop(x,y,z,a=1){
    const r=Math.hypot(x,z),[br,by]=cylindrical(r/a,y/a), radial=r?br/(r*a):0;
    return [x*radial,by/a,z*radial];
  }
  function field(p,state,kind){
    const a=kind==="ring"?[0,0,0]:loop(...p);
    const [x,y,z]=state.pos;
    const b=kind==="coil"?[0,0,0]:loop(p[0]-x,p[1]-y,p[2]-z,radius);
    return a.map((v,i)=>v*state.i1+b[i]*state.i2);
  }
  const disk=[];
  for(let j=0;j<10;j++)for(let k=0;k<48;k++){
    const r=radius*Math.sqrt((j+.5)/10),theta=TAU*(k+.5*(j%2))/48;
    disk.push([r*Math.cos(theta),r*Math.sin(theta)]);
  }
  function unitFlux(pos){
    let sum=0;
    for(const [dx,dz] of disk)sum+=cylindrical(Math.hypot(pos[0]+dx,pos[2]+dz),pos[1])[1];
    return sum*Math.PI*radius*radius/disk.length;
  }
  function clearance([x,y,z]){
    const rho=Math.hypot(x,z);
    return Math.hypot(y,Math.max(0,1-radius-rho,rho-1-radius));
  }
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  function trace(seed,sample,stepSize,limit=650,sense=1,escape=8){
    const points=[seed];let traveled=0;
    function direction(p){
      const b=sample(p),n=Math.hypot(...b);
      return n<1e-10?null:b.map(v=>sense*v/n);
    }
    for(let i=0;i<limit;i++){
      const p=points.at(-1),d=direction(p);if(!d)break;
      const h=stepSize(p);
      const mid=p.map((v,k)=>v+.5*h*d[k]),e=direction(mid);if(!e)break;
      const q=p.map((v,k)=>v+h*e[k]);traveled+=h;
      if(i>20 && traveled>h*12 && distance(q,seed)<h*.85 && e.reduce((s,v,k)=>s+v*(points[1][k]-seed[k]),0)>0){points.push(seed);break;}
      points.push(q);if(Math.hypot(...q)>escape)break;
    }
    return points;
  }
  // A single circular loop is mirror-symmetric about its plane. Integrate one
  // half of a meridional line, then reflect that solution to close the return.
  function meridian(start){
    let half=trace([start,0,0],p=>loop(...p),p=>Math.min(.07,.013+.11*Math.hypot(p[0]-1,p[1])),2300,1,36);
    const j=half.findIndex((p,i)=>i>2&&p[1]<=0);
    if(j<0)return half;
    const a=half[j-1],b=half[j],f=a[1]/(a[1]-b[1]);half=half.slice(0,j);
    const cross=[a[0]+f*(b[0]-a[0]),0,0];
    return [...half,cross,...half.slice().reverse().map(([x,y,z])=>[x,-y,z])];
  }
  const single=[.48,.65,.79,.89].map(meridian);
  window.RingField={radius,loop,field,unitFlux,clearance,trace,single};
})();
