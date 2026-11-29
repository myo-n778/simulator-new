(() => {
  "use strict";
  const F=window.RingField, tau=Math.PI*2, origin=[0,0,0], ringRadius=F.radius;
  const colors={coil:"#ff9847",ring:"#ffda65",coilField:"#50c8ff",ringField:"#ff7394",sum:"#c6a2ff",motion:"#78e5a6",axis:"#a1b0bf"};
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), shift=(p,v,m=1)=>p.map((x,k)=>x+m*v[k]);
  const rot=(r,t)=>[r*Math.cos(t),0,-r*Math.sin(t)];
  const circle=(p,r)=>Array.from({length:97},(_,k)=>shift(p,rot(r,tau*k/96)));
  function basis(view,yaw,pitch){
    if(view==="xy")return [[1,0,0],[0,1,0],[0,0,1]];
    if(view==="xz")return [[1,0,0],[0,0,-1],[0,1,0]];
    if(view==="yz")return [[0,0,-1],[0,1,0],[1,0,0]];
    const c=Math.cos(yaw),s=Math.sin(yaw),v=Math.cos(pitch),w=Math.sin(pitch);
    return [[c,0,-s],[-s*w,v,-c*w],[s*v,w,c*v]];
  }
  function fit(canvas){
    const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(2,window.devicePixelRatio||1);
    const pw=Math.max(1,Math.round(w*ratio)),ph=Math.max(1,Math.round(h*ratio));
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    const ctx=canvas.getContext("2d");ctx.setTransform(ratio,0,0,ratio,0,0);return {ctx,w,h};
  }
  function makeScene(canvas){
    const cam={view:"3d",yaw:.48,pitch:.53,zoom:1};let screen=null,cacheKey="",cache=[];
    function draw(s,opt){
      const {ctx,w,h}=fit(canvas);if(!w||!h)return;
      const [right,up,eye]=basis(cam.view,cam.yaw,cam.pitch), scale=Math.min(w/4.85,h/3.65)*cam.zoom, cx=w*.5,cy=h*.51;
      const proj=p=>[cx+scale*dot(p,right),cy-scale*dot(p,up),dot(p,eye)];
      screen={right,up,scale,ring:proj(s.pos),proj};
      const items=[];
      ctx.clearRect(0,0,w,h);ctx.lineCap="round";ctx.lineJoin="round";
      function stroke(p,q,color,width=1,alpha=1,head=false,dash=false){
        const a=proj(p),b=proj(q);if(Math.max(a[0],b[0])<0||Math.min(a[0],b[0])>w||Math.max(a[1],b[1])<0||Math.min(a[1],b[1])>h)return;
        items.push({z:(a[2]+b[2])*.5,paint(){
          ctx.globalAlpha=alpha;ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=width;
          if(dash)ctx.setLineDash([4,4]);
          ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();if(dash)ctx.setLineDash([]);
          if(head){const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<1)return;
            const ux=dx/len,uy=dy/len,size=Math.min(8,len*.72);
            ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-size*(ux+.52*uy),b[1]-size*(uy-.52*ux));ctx.lineTo(b[0]-size*(ux-.52*uy),b[1]-size*(uy+.52*ux));ctx.closePath();ctx.fill();}
        }});
      }
      function path(points,col,width,alpha=1){for(let i=1;i<points.length;i++)stroke(points[i-1],points[i],col,width,alpha);}
      function label(p,text,col,dy=0){const a=proj(p);items.push({z:100,paint(){ctx.globalAlpha=1;ctx.font='600 13px system-ui';ctx.strokeStyle="#11202c";ctx.lineWidth=3;ctx.strokeText(text,a[0]+4,a[1]+dy);ctx.fillStyle=col;ctx.fillText(text,a[0]+4,a[1]+dy);}});}
      function symbol(p,v,col,size=7,alpha=.92,dx=0){
        if(Math.abs(v)<1e-8)return;
        const [baseX,y,z]=proj(p),x=baseX+dx;items.push({z:z+.01,paint(){
          ctx.globalAlpha=alpha;ctx.strokeStyle=ctx.fillStyle=col;ctx.lineWidth=1.4;
          ctx.beginPath();ctx.arc(x,y,size,0,tau);ctx.stroke();ctx.beginPath();
          if(v>0){ctx.arc(x,y,Math.max(1.4,size*.26),0,tau);ctx.fill();}
          else{const k=size*.48;ctx.moveTo(x-k,y-k);ctx.lineTo(x+k,y+k);ctx.moveTo(x-k,y+k);ctx.lineTo(x+k,y-k);ctx.stroke();}
        }});
      }
      const cut=cam.view!=="3d" && !opt.projection;
      for(const [name,a,b] of [["xy",0,1],["xz",0,2],["yz",1,2]]){
        if(!opt[name]||(cut&&name!==cam.view))continue;
        for(let i=-4;i<=4;i++)for(const order of [[a,b],[b,a]]){
          const p=[0,0,0],q=[0,0,0];p[order[0]]=q[order[0]]=i*.5;p[order[1]]=-2;q[order[1]]=2;
          stroke(p,q,"#8599ab",.65,.25);
        }
      }
      if(opt.axes){
        for(let i=0;i<3;i++){const a=[0,0,0],b=[0,0,0];a[i]=-2.1;b[i]=2.13;
          if(Math.abs(dot(b,eye))>2.129)continue;
          const [bx,by]=proj(b);
          const fitX=(bx>cx?w-cx-28:cx-12)/Math.max(.01,Math.abs(bx-cx));
          const fitY=(by>cy?h-cy-16:cy-22)/Math.max(.01,Math.abs(by-cy));
          b[i]*=Math.min(1,fitX,fitY);
          stroke(a,b,colors.axis,1,.72,true);label(b,"+"+"xyz"[i],colors.axis,-4);}
        label(origin,"O",colors.axis,15);
      }
      const radialAngles=opt.multi?[0,Math.PI/3,2*Math.PI/3]:[0];
      const planeAngles=cut?(cam.view==="yz"?[Math.PI/2]:[0]):radialAngles;
      function arrowOn(p,col,kind,strength,size){
        if(!opt.arrows)return;const b=F.field(p,s,kind),mag=Math.hypot(...b);
        if(mag>1e-9)stroke(shift(p,b,-size*.5/mag),shift(p,b,size*.5/mag),col,2,strength,true);
      }
      function glyphs(kind,col){
        // Samples are always on the actual slice. Both normal and tangential
        // components are shown if a displaced source breaks meridional symmetry.
        const visible=["coil","ring","sum"].filter(key=>opt[key]&&(key==="sum"?Math.abs(s.i1)+Math.abs(s.i2):Math.abs(key==="coil"?s.i1:s.i2))>.0002);
        const dx=(visible.indexOf(kind)-(visible.length-1)/2)*8;
        for(let j=-3;j<=3;j++)for(let k=-4;k<=4;k++){
          const p=shift(shift(origin,right,k*.45),up,j*.45),b=F.field(p,s,kind),mag=Math.hypot(...b);
          if(mag<1e-7)continue;
          const normal=dot(b,eye),planar=shift(b,eye,-normal),gain=Math.min(.22/mag,.23);
          const brightness=Math.min(.95,1.15*Math.sqrt(mag));
          if(Math.hypot(...planar)*gain*scale>2)stroke(p,shift(p,planar,gain),col,1.6,brightness,opt.arrows);
          if(Math.abs(normal)>.04*mag)symbol(p,normal,col,Math.max(2.3,Math.min(6,2+3*Math.sqrt(Math.abs(normal)))),brightness,dx);
        }
      }
      function isolated(kind,center,a,current,col){
        if(!opt[kind]||Math.abs(current)<.0002)return;
        if(cut&&(cam.view==="xz"||Math.abs(dot(center,eye))>.00001)){glyphs(kind,col);return;}
        const intensity=Math.min(1,Math.sqrt(Math.abs(current)/a)),alpha=.08+.79*intensity;
        for(const theta of planeAngles)for(const side of [-1,1]){
          const c=Math.cos(theta)*side,d=Math.sin(theta)*side;
          for(const pts of F.single){
            const points=pts.map(([r,y])=>[center[0]+a*r*c,center[1]+a*y,center[2]+a*r*d]);
            path(points,col,.8+intensity*.75,alpha);
            for(const f of [.22,.70])arrowOn(points[Math.floor(f*(points.length-1))],col,kind,alpha,Math.min(.18,a*.4));
          }
        }
      }
      isolated("coil",origin,1,s.i1,colors.coilField);isolated("ring",s.pos,ringRadius,s.i2,colors.ringField);
      if(opt.sum&&(Math.abs(s.i1)+Math.abs(s.i2)>.0002)){
        if(cut&&(cam.view==="xz"||Math.abs(dot(s.pos,eye))>.00001)){glyphs("sum",colors.sum);}
        else{
          const ratio=Math.atan2(s.i2,s.i1),key=[...s.pos,ratio,cam.view,opt.multi,opt.projection].join("/");
          if(key!==cacheKey){
            const sample=p=>F.field(p,s,"sum");
            const h=p=>Math.min(.09,.012+.14*Math.min(Math.hypot(Math.hypot(p[0],p[2])-1,p[1]),Math.hypot(Math.hypot(p[0]-s.pos[0],p[2]-s.pos[2])-ringRadius,p[1]-s.pos[1])));
            cache=[];for(const theta of planeAngles)for(const side of [-1,1]){
              for(const [center,a,f] of [[origin,1,.62],[origin,1,.85],[s.pos,ringRadius,.7]]){
                const seed=shift(center,[Math.cos(theta),0,Math.sin(theta)],a*f*side);
                let pts=F.trace(seed,sample,h,560,1,6);
                if(pts.at(-1)!==seed){const back=F.trace(seed,sample,h,560,-1,6);pts=back.reverse().slice(0,-1).concat(pts);}
                cache.push(pts);
              }
            }cacheKey=key;
          }
          const alpha=Math.min(.90,Math.sqrt(Math.abs(s.i1)+Math.abs(s.i2)/ringRadius));
          for(const pts of cache){path(pts,colors.sum,1.5,alpha);if(pts.length>2)arrowOn(pts[Math.floor(pts.length*.36)],colors.sum,"sum",alpha,.17);}
        }
      }
      function conductor(center,a,col,current,kind){
        const normalOffset=dot(center,eye), intensity=Math.min(1,3*Math.sqrt(Math.abs(current)/a));
        if(cut&&cam.view!=="xz"){
          if(Math.abs(normalOffset)>a)return;
          const tangent=cam.view==="xy"?[1,0,0]:[0,0,1],centerOn=shift(center,eye,-normalOffset);
          const half=Math.sqrt(Math.max(0,a*a-normalOffset*normalOffset));
          for(const sign of [-1,1]){
            const p=shift(centerOn,tangent,sign*half),b=[(p[2]-center[2])/a,0,-(p[0]-center[0])/a];
            const g=proj(p);items.push({z:g[2],paint(){ctx.globalAlpha=1;ctx.fillStyle=col;ctx.beginPath();ctx.arc(g[0],g[1],5,0,tau);ctx.fill();}});
            if(opt.current && Math.abs(current)>.0002)symbol(p,current*dot(b,eye),kind==="ring"?"#ff637b":"#fff1d9",9,intensity);
          }return;
        }
        if(cut&&cam.view==="xz"&&Math.abs(normalOffset)>.00001)return;
        path(circle(center,a),col,kind==="ring"?4.3:5.1);
        if(opt.current&&Math.abs(current)>.0002){
          for(const theta of [.05,Math.PI*.66,Math.PI*1.31]){
            const sign=Math.sign(current),d=.18*sign;
            stroke(shift(center,rot(a,theta-d)),shift(center,rot(a,theta+d)),kind==="ring"?"#ff4e70":"#ffe1c0",3,intensity,true);
          }
        }
      }
      conductor(origin,1,colors.coil,s.i1,"coil");conductor(s.pos,ringRadius,colors.ring,s.i2,"ring");
      const ringInPlane=!cut||(cam.view==="xz"?Math.abs(s.pos[1])<.00001:Math.abs(dot(s.pos,eye))<=ringRadius);
      if(opt.flux&&(!cut||cam.view==="xz"&&ringInPlane)){
        const pts=circle(s.pos,ringRadius).map(proj);
        items.push({z:dot(s.pos,eye)-.002,paint(){ctx.globalAlpha=.19;ctx.fillStyle=s.flux<0?"#e794ea":"#61dbed";ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}});
        if(Math.abs(s.flux)>.0001){const sign=Math.sign(s.flux);if(cam.view==="xz")symbol(s.pos,sign,"#a7f1ed",9);
          else stroke(s.pos,shift(s.pos,[0,1,0],sign*Math.min(.65,Math.abs(s.flux)*2.8)),"#a7f1ed",2,1,true);}
      }
      if(opt.flux&&cut&&cam.view!=="xz"&&ringInPlane){
        const offset=dot(s.pos,eye),mid=shift(s.pos,eye,-offset);
        const half=Math.sqrt(Math.max(0,ringRadius**2-offset**2));
        const color=s.flux<0?"#e794ea":"#a7f1ed";
        stroke(shift(mid,right,-half),shift(mid,right,half),color,3,.65);
        if(Math.abs(s.flux)>.0001)stroke(mid,shift(mid,[0,1,0],Math.sign(s.flux)*Math.min(.65,Math.abs(s.flux)*2.8)),color,2,1,true);
      }
      if((!cut||Math.abs(dot(s.pos,eye))<.00001)&&Math.hypot(...s.vel)>.001)stroke(s.pos,shift(s.pos,s.vel,.65),colors.motion,3,1,true);
      items.sort((a,b)=>a.z-b.z);for(const item of items)item.paint();ctx.globalAlpha=1;
      return ringInPlane;
    }
    return {cam,draw,screen:()=>screen,reset(){Object.assign(cam,{view:"3d",yaw:.48,pitch:.53,zoom:1});}};
  }
  function graph(canvas,s){
    const {ctx,w,h}=fit(canvas);if(!w||!h)return;ctx.clearRect(0,0,w,h);
    const left=49,right=w-10,top=8,bottom=h-20,row=(bottom-top)/5,end=Math.max(12,s.time),start=end-12;
    const data=s.history.filter(v=>v[0]>=start-.05).concat([[s.time,s.i1,s.flux,s.rate,s.emf,s.i2]]);
    const labels=["I₁","Φ₁","dΦ/dt","V","I₂"],cols=[colors.coil,colors.coilField,"#a7e6c0","#c6a2ff",colors.ringField];
    const peaks=labels.map((_,i)=>Math.max(.05,...data.map(a=>Math.abs(a[i+1]))));peaks[2]=peaks[3]=Math.max(peaks[2],peaks[3]);
    for(let i=0;i<5;i++){
      const y=top+row*(i+.5),max=2**Math.ceil(Math.log2(peaks[i]));
      ctx.strokeStyle="#344755";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
      ctx.font="bold 12px system-ui";ctx.fillStyle=cols[i];ctx.fillText(labels[i],2,y);
      ctx.font="10px system-ui";ctx.fillStyle="#a3b5bf";ctx.fillText("±"+Number(max.toPrecision(2)),2,y+11);
      ctx.strokeStyle=cols[i];ctx.lineWidth=1.8;ctx.beginPath();
      data.forEach((a,j)=>{const x=Math.max(left,left+(a[0]-start)/12*(right-left)),py=y-a[i+1]/max*row*.42;j?ctx.lineTo(x,py):ctx.moveTo(x,py);});ctx.stroke();
    }
    ctx.font="11px system-ui";ctx.fillStyle="#bacbd4";for(let i=0;i<=4;i++){ctx.textAlign=i===4?"right":i===0?"left":"center";ctx.fillText((start+3*i).toFixed(1)+" s",left+(right-left)*i/4,h-4);}ctx.textAlign="left";
  }
  window.RingRender={makeScene,graph,basis};
})();
