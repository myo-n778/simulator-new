// Orthographic camera. Project one world-space model rather than warping
// a flat illustration. Render the back and front of the transparent solid
// separately; the ellipses below are exact projections of horizontal discs.
((root, G) => {
  "use strict";
  const {scale,add,dot,radial}=G, PI=Math.PI, TAU=2*PI, up=[0,1,0], zero=[0,0,0];
  const limit=(v,a,b)=>Math.max(a,Math.min(v,b));
  const light="#a0e8ff", blue="#5cbdfc", gold="#ffcf56", yellow="#ffe49a", mint="#58efd4";
  const font='system-ui, "Hiragino Sans", sans-serif';

  function draw(canvas, space, view) {
    const {s,radius:R,half:h,sign,rays}=space, {yaw,pitch,zoom,part,follow,normal}=view;
    const sphere=s.shape==="point", wire=s.shape==="line", sheet=!sphere&&!wire;
    const cam=G.camera(yaw,pitch), el=Math.sin(pitch), tilt=Math.cos(pitch);
    const ctx=canvas.getContext("2d",{alpha:false}), w=canvas.clientWidth,H=canvas.clientHeight;
    if(!w||!H) return [];
    const dpr=Math.min(2.5,window.devicePixelRatio||1,3000/Math.max(w,H));
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(H*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(H*dpr);
    }
    ctx.setTransform(canvas.width/w,0,0,canvas.height/H,0,0);
    ctx.lineCap=ctx.lineJoin="round";ctx.globalAlpha=1;
    const compact=w<520, size=limit(Math.min(w/650,H/440),.73,1.23);
    const tail=G.extension(space), span=R+tail;
    const extra=view.outside&&view.lines&&!follow&&sign&&!sphere;
    const sheetSpan=1.30*R, sheetWidth=sheetSpan*(Math.abs(Math.cos(yaw))+Math.abs(Math.sin(yaw)));
    const extentX=sphere||wire?span:sheetWidth;
    const segmentLength=h+Math.max(.085,R*.63);
    const extentY=sphere?span:wire?Math.max((h+(extra?R*.4:0))*tilt+span*Math.abs(el), (segmentLength+.022)*tilt):
      Math.max((h+tail)*tilt+(extra?1.21:1)*R*Math.abs(el),sheetWidth*Math.abs(el));
    const safeHeight=H-(compact?48:25);
    const px=zoom*Math.min((w-32)/(2*Math.max(.285,extentX)),safeHeight/(2*Math.max(.30,extentY)));
    const x0=w*.5+view.dx*w, y0=H*.5+view.dy*H+(compact?11:0);
    const origin=[x0,y0,0], radius=R*px;
    const probe=G.probe(space,part==="all"?(sheet&&el<0?"bottom":space.parts[0].id):part,view.index);
    const focus=part!=="all"||follow||normal;
    const selected=focus?probe.hit:null;
    const projected=[],inFront=el>=0?"top":"bottom";
    const pick=part==="all"?null:part;
    function project(v) {
      const [u,vv,depth]=cam.project(v);
      return [x0+px*u,y0-px*vv,depth];
    }
    function path(points,closed=false) {
      ctx.beginPath();
      points.forEach(([x,y],i)=>{if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
      if(closed)ctx.closePath();
    }
    function fill(color,opacity=1) {
      ctx.fillStyle=color;ctx.globalAlpha=opacity;ctx.fill();ctx.globalAlpha=1;
    }
    function stroke(color,width=1,opacity=1,dash=[]) {
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=opacity;ctx.setLineDash(dash);
      ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
    }
    function segment(a,b,...args) {path([a,b]);stroke(...args);}
    function disk([x,y],r,color,opacity=1) {
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);fill(color,opacity);
    }
    function ellipse(center,rx,ry) {
      ctx.beginPath();ctx.ellipse(center[0],center[1],rx,Math.max(.05,ry),0,0,TAU);
    }
    function shade(g,stops) {
      for(const [position,color] of stops)g.addColorStop(position,color);
      return g;
    }
    function text(str,x,y,color,sz=14,align="center",weight=600){
      ctx.font=weight+" "+sz+"px "+font;ctx.textAlign=align;ctx.textBaseline="middle";
      ctx.fillStyle=color;ctx.fillText(str,x,y);
    }
    function curve(fn,a,b,n=50) {
      return Array.from({length:n+1},(_,i)=>project(fn(a+(b-a)*i/n)));
    }
    const ring=(a,y)=>[R*Math.sin(a),y,R*Math.cos(a)];
    const glow=shade(ctx.createRadialGradient(w*.49,H*.43,0,w*.5,H*.45,Math.max(w*.7,H*.79)),
      [[0,"#163954"],[.55,"#0b2238"],[1,"#07192c"]]);
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,H);
    ctx.fillStyle="#85c5dc25";
    for(let x=w/2%24;x<w;x+=24)for(let y=H/2%24;y<H;y+=24)ctx.fillRect(x,y,1.2,1.2);

    // Split a parametric grid at the silhouette, with the actual depth
    // of each vertex used for the hidden arcs.
    function mesh(pts,front,opacity) {
      ctx.beginPath();
      for(let i=1;i<pts.length;i++){
        const a=pts[i-1],b=pts[i];
        if((a[2]+b[2]>=0)===front){ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);}
      }
      stroke(light,front?1:.75,opacity);
    }
    function ball(front) {
      if(!view.surface)return;
      const a=front?1:.42;
      ellipse(origin,radius,radius);
      if(!front) {
        const glass=shade(ctx.createRadialGradient(x0,y0,0,x0,y0,radius),
          [[0,"#1a7ebe23"],[.65,"#278cdc36"],[.92,"#2eafff50"],[1,"#6fe2ff8e"]]);
        fill(glass);
      } else {
        const glass=shade(ctx.createRadialGradient(x0-.45*radius,y0-.66*radius,.02*radius,x0,y0,1.1*radius),
          [[0,"#82deff45"],[.5,"#378fe50a"],[.9,"#258bb211"],[1,"#9be2ff5c"]]);
        fill(glass);stroke(light,pick?3.2:1.75,.95);
      }
      for(let k=-2;k<=2;k++){
        const b=k*PI/6,y=R*Math.sin(b),q=R*Math.cos(b);
        mesh(curve(t=>[q*Math.sin(t),y,q*Math.cos(t)],0,TAU,86),front,a*(k===0?.48:.245));
      }
      for(let k=0;k<6;k++) {
        const v=radial(k*PI/6);
        mesh(curve(t=>[R*v[0]*Math.sin(t),R*Math.cos(t),R*v[2]*Math.sin(t)],0,TAU,86),front,a*.24);
      }
    }
    function cylinder(front) {
      if(!view.surface)return;
      const side=pick==="side", faded=pick&&!side, near=front?0:PI;
      const arc=(y)=>curve(t=>ring(t+yaw+near,y),-PI/2,PI/2,60);
      const top=arc(h),bottom=arc(-h);
      const alpha=faded?.46:1;
      path(top.concat(bottom.slice().reverse()),true);
      const glass=shade(ctx.createLinearGradient(x0-radius,y0,x0+radius,y0),
        [[0,"#63daff"],[.11,"#359ef2"],[.26,"#75e4ff"],[.47,"#2077d5"],[.84,"#2085d7"],[1,"#6adaff"]]);
      fill(glass,(side?.33:front?.125:.155)*alpha);
      for(let i=1;i<4;i++){path(arc(h*(.5*i-1)));stroke(light,.95,alpha*(front?.27:.135));}
      for(let j=0;j<12;j++){
        const t=j*TAU/12;
        if((Math.cos(t-yaw)>=0)===front)segment(project(ring(t,h)),project(ring(t,-h)),light,1,alpha*(front?.23:.12));
      }
      if(front) for(const i of [0,60])segment(top[i],bottom[i],light,side?2.8:1.7,alpha*.84);
      const name=front?inFront:(inFront==="top"?"bottom":"top");
      const center=project([0,name==="top"?h:-h,0]),highlight=pick===name;
      ellipse(center,radius,radius*Math.abs(el));
      fill(highlight?"#61eaff":"#58bafa",highlight?.42:pick?.045:front?.17:.11);
      stroke(highlight?mint:light,highlight?3:1.6,highlight?1:pick?.5:front?.96:.59,front||highlight?[]:[5,4]);
      if(front) {
        path(el>=0?bottom:top);stroke(light,1.35,alpha*.72);
      }
    }
    function faceOn(p,dir,active,alpha=1) {
      const b=(active?8.1:6.9)*size;
      disk(p,b,"#0d2133",alpha);
      stroke(active?"#fff1b7":gold,1.8,alpha);
      if(dir>0) disk(p,b*.36,yellow,alpha);
      else for(const v of [-1,1]) {
        const a=b*.48;
        segment([p[0]-a,p[1]+v*a],[p[0]+a,p[1]-v*a],yellow,1.9,alpha);
      }
    }
    function arrow(a,b,color,width,alpha=1,head=10,dash=[]) {
      const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
      if(l<1)return;
      const x=dx/l,y=dy/l,n=Math.min(l*.55,head*size),u=b[0]-n*x,v=b[1]-n*y;
      segment(a,[u+x*n*.23,v+y*n*.23],color,width,alpha,dash);
      path([b,[u-y*n*.43,v+x*n*.43],[u+n*x*.13,v+n*y*.13],[u+y*n*.43,v-x*n*.43]],true);
      fill(color,alpha);
    }
    const red=sign>0?"#ff715c":sign<0?"#68aaff":"#8199aa";
    function chargeSymbol(p,r,opacity=1){
      const a=r*.42;
      if(!sign)return;
      segment([p[0]-a,p[1]],[p[0]+a,p[1]],"#fff",Math.max(1.45,r*.135),opacity);
      if(sign>0)segment([p[0],p[1]-a],[p[0],p[1]+a],"#fff",Math.max(1.45,r*.135),opacity);
    }
    function bead(p,r) {
      const core=shade(ctx.createRadialGradient(p[0]-r*.32,p[1]-r*.52,0,p[0],p[1],r),
        [[0,sign?"#ffede1":"#c7d9e2"],[.42,red],[1,sign>0?"#c62421":sign<0?"#204fac":"#425a72"]]);
      ctx.shadowColor=red+"65";ctx.shadowBlur=14;disk(p,r,core);ctx.shadowBlur=0;
      stroke(sign>0?"#ffac8b":"#b9defd",1.5);chargeSymbol(p,r);
      if(!sign)text("0",p[0],p[1],"white",Math.min(17,r*1.35));
    }
    function source() {
      if(sphere) {
        bead(origin,limit(radius*.154,12,22));return;
      }
      if(wire) {
        const a=project([0,segmentLength,0]),b=project([0,-segmentLength,0]),width=limit(radius*.126,12,20);
        if(Math.abs(a[1]-b[1])<24) {bead(origin,12*size);return;}
        const paint=shade(ctx.createLinearGradient(x0-width/2,y0,x0+width/2,y0),
          [[0,sign>0?"#a02c26":sign?"#154692":"#334d65"],[.31,red],[.7,red],[1,sign>0?"#a82e26":sign?"#154492":"#314660"]]);
        segment(a,b,paint,width);
        const n=Math.floor(Math.abs(a[1]-b[1])/41);
        for(let i=0;i<n;i++)chargeSymbol([x0,a[1]+(b[1]-a[1])*(i+.5)/n],width*.55);
      } else {
        const t=sheetSpan;
        const diskEdge=curve(a=>ring(a,0),0,TAU,80);
        const corners=[[-t,0,t],[t,0,t],[t,0,-t],[-t,0,-t]].map(project);
        path(corners,true);fill(sign>0?"#ee553b":sign?"#326ce9":"#92abbe",.42);stroke(red,1.7,.9);
        if(Math.abs(el)<.045) {
          const width=2*sheetWidth*px;
          segment([x0-width/2,y0],[x0+width/2,y0],red,9.5);
          for(let i=-3;i<=3;i++) chargeSymbol([x0+i*width/7,y0],8);
          return;
        }
        path(diskEdge,true);fill(red,.24);stroke(red,1.25,.86,[5,4]);
        for(let i=-2;i<=2;i++) {
          const d=t*i/3;
          segment(project([d,0,t]),project([d,0,-t]),red,.9,.55);
          segment(project([t,0,d]),project([-t,0,d]),red,.9,.55);
        }
        for(let i=-2.5;i<=2.5;i++) for(let j=-2.5;j<=2.5;j++){
          if(Math.abs(i)!==2.5&&Math.abs(j)!==2.5)continue;
          const p=project([t*i/3,0,t*j/3]);
          if(Math.abs(el)>.25 || (i+j)%2===0)chargeSymbol(p,limit(t*px/14,5.5,11),.92);
        }
      }
    }

    // Each crossing belongs to exactly one point along the field line.
    // The arrow is placed beyond that point so it never obscures the dot.
    const items=rays.map(ray=>{
      const A=project(ray.origin),P=project(ray.p);
      const end=project(add(ray.p,scale(ray.normal,tail)));
      const depth=dot(cam.eye,ray.normal);
      const rear=depth<-.00001;
      const active=selected===ray;
      const muted=(follow&&!active)||(pick&&pick!==ray.face);
      const alpha=active?1:muted?.095:rear?(sheet?.82:.47):1;
      return {ray,A,P,end,depth,rear,active,muted,alpha};
    }).sort((a,b)=>a.P[2]-b.P[2]);
    function drawRay(t) {
      const {ray,A,P,end,rear,alpha,active,depth}=t;
      if(!view.lines||follow&&!active)return;
      const ink=active?"#fff3a8":rear?"#ffca65":gold;
      const weight=(active?3.5:rear&&!sheet?1.65:2.1)*size;
      if(Math.abs(depth)>=.9999)return;
      const beyond=project(add(ray.p,scale(ray.normal,tail*.22)));
      if(active&&normal) {
        // Separate the two arrowheads on the same line. E is indicated
        // just inside the surface, n outside it, both in world space.
        const inner=project(add(ray.origin,scale(ray.normal,ray.distance*.76)));
        const inward=project(add(ray.origin,scale(ray.normal,ray.distance*.32)));
        segment(A,P,"#00131d",weight+3,.85);
        segment(A,P,ink,weight);
        segment(P,end,gold,1.7,.8);
        if(sign>0)arrow(A,inner,ink,weight,1,16);
        else arrow(P,inward,ink,weight,1,16);
        return;
      }
      if(active)segment(A,end,"#00131d",weight+3,.85);
      segment(A,beyond,ink,weight,alpha*(active?.96:.85));
      if(sign>0)arrow(beyond,end,ink,weight,alpha,active?15:12);
      else arrow(end,beyond,ink,weight,alpha,active?15:12);
    }
    function crossing(t) {
      const {ray,P,active,depth,alpha,muted,rear}=t;
      if((follow&&!active)||(muted&&pick)||!view.lines)return;
      if(sheet&&Math.abs(el)>.99999&&ray.face!==inFront&&!pick&&!active)return;
      if(sheet&&Math.abs(el)>.99999&&selected&&selected.face!==inFront&&
        !active&&ray.origin.every((x,i)=>selected.origin[i]===x))return;
      if(!view.hits&&Math.abs(depth)<.9999)return;
      const b=(active?6:rear&&!sheet?3.5:4.2)*size;
      if(active&&!follow) {disk(P,b+6,"#ecfced",.18);stroke("#fffdee",1.7);}
      if(Math.abs(depth)>=.9999){
        faceOn(P,sign*depth,active,active?1:Math.max(.72,alpha));
        if(view.hits) {ellipse(P,9.3*size,9.3*size);stroke("#f7ffff",1.55*size);}
      }
      else {
        disk(P,b,active?"#fff8cc":"#f5ffff",alpha);
        stroke("#123c54",1.45,alpha);
      }
      projected.push({x:P[0],y:P[1],ray,depth:P[2]});
    }
    function vectors(){
      if(!focus)return;
      const {p,normal:n,E,part:f}=probe;
      const base=project(p),en=Math.hypot(...E),len=tail*.96;
      if(normal) {
        const end=project(add(p,scale(n,len)));
        if(Math.abs(dot(n,cam.eye))<.9999) {
          arrow(base,end,mint,3.25*size,.96,16,[5,4]);
        } else {
          ellipse(base,11*size,11*size);stroke(mint,2);
        }
      }
      if(!f.transverse){
        if(view.lines&&sign){
          // For a cap on a line-charge cylinder E is radial, while on
          // the side of a sheet pillbox it is axial. Show the tangent.
          const dir=scale(E,1/en),k=f.id==="side"?h:R;
          const start=project(add(p,scale(dir,-.28*k)));
          const end=project(add(p,scale(dir,.35*k)));
          if(Math.abs(dot(dir,cam.eye))>.9999)faceOn(base,dot(dir,cam.eye),true);
          else {
            arrow(start,end,"#061424",6*size,.92,16);
            arrow(start,end,gold,3.3*size,1,16);
          }
        }
        // A hollow mint ring is a measurement point, not a crossing.
        ellipse(base,5.75*size,5.75*size);stroke(mint,2.5);
      }
    }
    function outsideRays(front){
      if(!extra)return;
      for(const {origin:source,out,distance} of space.outside){
        const d=dot(out,cam.eye);
        if((d>=0)!==front)continue;
        if(sheet&&Math.abs(el)>.99999&&!front)continue;
        const a=project(source),b=project(add(source,scale(out,distance+tail)));
        const alpha=pick?.12:front?.72:.52;
        if(Math.abs(d)>=.9999)faceOn(b,d*sign,false,alpha);
        else if(sign>0)arrow(a,b,gold,1.6*size,alpha,10);
        else arrow(b,a,gold,1.6*size,alpha,10);
      }
    }
    const shell=sphere?ball:cylinder;
    outsideRays(false);
    shell(false);
    for(const t of items) if(t.rear&&!t.active)drawRay(t);
    for(const t of items) if(t.rear&&!t.active)crossing(t);
    if(!sphere)source();
    for(const t of items) if(!t.rear&&!t.active)drawRay(t);
    shell(true);
    outsideRays(true);
    for(const t of items) if(!t.rear&&!t.active)crossing(t);
    const highlighted=selected&&items.find(o=>o.active);
    if(highlighted)drawRay(highlighted);
    vectors();
    if(highlighted)crossing(highlighted);
    if(sphere||wire&&Math.abs(tilt)<.065)source();
    if(follow&&selected){
      const marker=project(G.trace(space,selected,view.position).point);
      ellipse(marker,11*size,11*size);stroke("#071d2a",5.3*size);
      stroke("#ffe373",3.1*size);
    }

    if(sheet&&pick!=="side"&&Math.abs(el)>.99999&&sign&&view.lines) {
      const which=pick==="top"||pick==="bottom"?pick:inFront;
      const toEye=(which===inFront?1:-1)*sign>0;
      const msg=(which==="top"?"上面":"下面")+"  "+(toEye?"⊙ 手前向き":"⊗ 奥向き");
      const bw=compact?110:145;
      ctx.fillStyle="#061b30e6";ctx.fillRect(w-bw-6,H-34,bw,29);
      text(msg,w-13,H-19,yellow,compact?12:15,"right");
    }
    // Orthographic scale bar stays in screen space when zooming.
    const step=[.01,.02,.05,.1,.2,.5,1].filter(d=>d*px<=(compact?67:105)).pop()||.01;
    const x=compact?13:21,y=H-13,m=step*px;
    ctx.shadowColor="#061626";ctx.shadowBlur=3;
    path([[x,y-5],[x,y],[x+m,y],[x+m,y-5]]);stroke("#caddeb",1.5);
    text(Math.round(step*100)+" cm",x,y-17,"#dcf1ff",compact?11:13,"left");
    ctx.shadowBlur=0;
    // Keep an unforeshortened E–n diagram when a 3D arrow points directly
    // at the observer. This is the local plane, not a second projection.
    if(normal&&sign&&view.lines&&!compact&&w>=1.35*H&&zoom<=1.25&&!(sheet&&Math.abs(el)>.99999)) {
      const ox=w-78,oy=H-82,angle=probe.part.transverse?(sign===1?0:180):90;
      ctx.fillStyle="#0a2034ec";ctx.fillRect(ox-64,oy-73,128,147);
      text("法線との角度",ox,oy-55,"#cae6f6",13);
      segment([ox-42,oy],[ox+41,oy],"#7895ac",1.25,.84,[3,4]);
      arrow([ox,oy],[ox,oy-37],mint,2.6,1,8);
      text("n",ox-14,oy-32,mint,15);
      arrow([ox,oy],angle===0?[ox,oy-24]:angle===180?[ox,oy+29]:[ox+35,oy],gold,2.5,1,8);
      disk([ox,oy],3,"white");
      text("E",ox+(angle===90?45:13),oy+(angle===0?-19:angle===180?23:0),gold,15);
      text(angle+"°",ox,oy+51,"#fff",18);
    }
    return projected;
  }
  root.GaussDrawing={draw};
})(window,window.GaussSpace);
