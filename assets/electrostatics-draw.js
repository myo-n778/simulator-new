// One 800 × 456 drawing space for live views and both sides of a snapshot.
// Positive y points up in all equations. Only projection to canvas flips it.
(() => {
  "use strict";
  const M = window.Electrostatics, {clamp} = M;
  const ink="#f4f9ff", soft="#bbcedf", grid="#365064", thin="#7594a9",
        aqua="#63eadb", gold="#ffda76", red="#ff8b79", blue="#73bcff",
        violet="#ddb7ff", night="#0c2032", tau=2*Math.PI;
  const sign = x => x>0 ? "+" : x<0 ? "−" : "0";
  const hue = x => x>0 ? red : x<0 ? blue : soft;
  const number = (x,d=2) => (Math.abs(x)<.5*10**-d ? "0" : String(+x.toFixed(d))).replace("-","−");
  const cache = { field: "", curves: [] };
  const fieldX = x => 400+8*x, fieldY = y => 225-8*y;
  const potentialX = x => 145+685*x, potentialY = y => 351-685*y;
  const rodX = near => 160+near*1.66;
  const capPos = gap => [390-21*gap,410+21*gap]; // 42 units per mm between inner faces

  function draw(canvas,id,s,m,v) {
    const ctx=canvas.getContext("2d");
    const small=canvas.clientWidth<545, factor=small ? 1.21 : 1;
    const dim = (n=18) => Math.round(n*factor);
    const sx=canvas.width/800, sy=canvas.height/456;
    ctx.setTransform(sx,0,0,sy,0,0);
    ctx.lineCap="round";ctx.lineJoin="round";
    function box(x,y,w,h,r,c,stroke=null,lw=1) {
      ctx.beginPath(); ctx.roundRect(x,y,w,h,r);
      if(c){ctx.fillStyle=c;ctx.fill();}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}
    }
    function path(points,c,lw=2,dash=[],fill="") {
      if(!points.length)return;
      ctx.beginPath(); ctx.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
      if(c){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
    }
    const line=(x,y,u,w,c,lw=2,dash=[])=>path([[x,y],[u,w]],c,lw,dash);
    function oval(x,y,rx,ry,fill,c=null,lw=1,dash=[]) {
      ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);
      if(fill){ctx.fillStyle=fill;ctx.fill();}
      if(c){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
    }
    const dot=(x,y,r,c,edge=null,lw=1)=>oval(x,y,r,r,c,edge,lw);
    function text(t,x,y,c=ink,size=18,align="center",weight=600,outline=false,max=790) {
      ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline="middle";
      ctx.font=weight+" "+dim(size)+"px system-ui,'Hiragino Sans','Yu Gothic',sans-serif";
      if(outline){ctx.lineWidth=6;ctx.strokeStyle=night;ctx.strokeText(t,x,y,max);}
      ctx.fillText(t,x,y,max);
    }
    function tip(x,y,a,c,size) {
      const h=size*.5,dx=Math.cos(a),dy=Math.sin(a);
      path([[x,y],[x-dx*size-dy*h,y-dy*size+dx*h],[x-dx*size+dy*h,y-dy*size-dx*h]],null,0,[],c);
    }
    function arrow(x,y,u,w,c,lw=3,head=11,dash=[]) {
      const d=Math.hypot(u-x,w-y),a=Math.atan2(w-y,u-x);
      if(d<1e-6) return;
      const h=Math.min(head,d*.75);
      line(x,y,u-Math.cos(a)*h*.55,w-Math.sin(a)*h*.55,c,Math.min(lw,d*.6),dash);
      tip(u,w,a,c,h);
    }
    function dimension(x,u,y,label,c=soft) {
      line(x,y-7,x,y+7,c,1.8);line(u,y-7,u,y+7,c,1.8);
      line(x,y,u,y,c,1.6);tip(u,y,0,c,9);tip(x,y,Math.PI,c,9);
      text(label,(u+x)*.5,y-21,c,17,"center",650,true);
    }
    function metal(x,y,u,w,colors) {
      const g=ctx.createLinearGradient(x,y,u,w);
      colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
      return g;
    }
    function charge(x,y,q,r=25,grab=false) {
      if(grab)oval(x,y,r+7,r+7,null,hue(q),1.5,[3,6]);
      const g=ctx.createRadialGradient(x-r*.3,y-r*.46,r*.03,x,y,r);
      const col=q>0?["#ffcfb7","#f86853","#b43131"]:q<0?["#bde9ff","#368bdf","#134fa9"]:["#d7e2eb","#8294a8","#405670"];
      [0,.55,1].forEach((v,i)=>g.addColorStop(v,col[i]));
      dot(x,y,r,g,hue(q),1.8);
      if(!q)text("0",x,y,"#fff",r*.87);
      else {
        line(x-r*.45,y,x+r*.45,y,"white",r*.155);
        if(q>0)line(x,y-r*.45,x,y+r*.45,"white",r*.155);
      }
    }
    function marker(x,y,label,c) {
      dot(x,y,14,night,c,2.5);
      text(label,x,y+.5,c,16,"center",750);
    }
    function background() {
      ctx.fillStyle=night;ctx.fillRect(0,0,800,456);
      for(let i=0;i<800;i+=20)for(let j=8;j<456;j+=20)
        dot(i,j,1.1,"#274155");
    }
    function force() {
      const x=400-s.r*4.4, u=800-x, y=120;
      line(24,y,776,y,grid,1.6,[5,6]);
      for(let i=-35;i<=35;i+=5) {
        const px=400+8.8*i;
        line(px,202,px,210,thin,1.5);
      }
      for (const [px,delta,q,name] of [[x,-1,s.a,"A"],[u,1,s.b,"B"]]) {
        text(name+"   "+(q>0?"+":"")+number(q)+" nC",px+delta*23,39,hue(q),20,"center",700);
        line(px,156,px,216,thin,1.4,[4,5]);
        charge(px,y,q,27,true);
      }
      dimension(x,u,209,"r = "+s.r+" cm");
      if(m.force) {
        // Mark direction at the two charges. The graph below has a common
        // linear force scale, even when long arrows don't fit between A and B.
        const direction=Math.sign(m.right),length=14+112*m.force/(m.force+4e-6);
        const crowded=direction<0 && u-x<2*(length+39);
        for(const [px,d,dy] of [[x,-direction,-1],[u,direction,1]]) {
          const yy=y+(crowded?dy*40:0);
          const start=px+(crowded?0:30*d);
          if(crowded)line(px,y+27*dy,px,yy,thin,1.8);
          arrow(start,yy,start+d*length,yy,gold,5,16);
        }
      }
      line(24,237,776,237,grid,1.4);
      // Fixed 0–15 µN vertical scale for |qa,b| <= 4 nC and 10–60 cm.
      const X=r=>76+(r-10)*9, Y=f=>409-9.1*f*1e6;
      for (const i of [0,5,10,15]) {
        const yy=Y(i/1e6);
        line(74,yy,532,yy,grid,1.25);
        text(String(i),59,yy,soft,15,"right");
      }
      text("F (µN)",76,255,soft,15,"left");
      for (let r=10;r<=60;r+=10)text(String(r),X(r),430,soft,15);
      text("r (cm)",549,430,soft,15,"left");
      const pts=[];
      for(let r=10;r<=60;r+=.25)pts.push([X(r),Y(M.coulomb({...s,r}).force)]);
      path(pts,aqua,3.2);
      const xx=X(s.r),yy=Y(m.force);
      line(xx,409,xx,yy,gold,1.5,[5,5]);dot(xx,yy,7,gold,night,2);
      text(m.right>0?"反発":m.right<0?"引力":"力は 0",661,282,gold,23);
      text(Number((m.force*1e6).toPrecision(3))+" µN",661,331,ink,25,"center",700,false,212);
      text("両方の力の大きさ",661,374,soft,16);
    }

    function fields() {
      for(let x=-50;x<=50;x+=10)line(fieldX(x),0,fieldX(x),456,x?grid:thin,x?.85:1.3);
      for(let y=-30;y<=30;y+=10)line(0,fieldY(y),800,fieldY(y),y?grid:thin,y?.85:1.3);
      if(s.lines) {
        const key=s.a+"/"+s.b;
        if(cache.field!==key){cache.field=key;cache.curves=M.fieldLines(s);}
        for(const curve of cache.curves) {
          const pts=curve.map(([x,y])=>[fieldX(x),fieldY(y)]);
          path(pts,"#559dba",1.75);
          for(let i=16;i<pts.length-3;i+=36){
            const a=pts[i],b=pts[i-1];
            tip(a[0],a[1],Math.atan2(a[1]-b[1],a[0]-b[0]),"#8cd3e7",10);
          }
        }
      }
      for(const [x,q,name] of [[240,s.a,"A"],[560,s.b,"B"]]) {
        if(q)charge(x,225,q,21);
        else oval(x,225,18,18,null,thin,1.7,[4,4]);
        const yy=Math.abs(s.x-(x-400)/8)<9 && s.y<0 ? 184 : 268;
        text(name+" "+(q>0?"+":"")+number(q)+" nC",x,yy,hue(q),17,"center",700,true);
      }
      const x=fieldX(s.x),y=fieldY(s.y);
      if(m.singular) {
        oval(x,y,30,30,null,gold,3,[5,4]);
        text("電荷の位置では定義できません",400,414,gold,18,"center",700,true);
        return;
      }
      // One scale factor per diagram; preserve the vector identity at all times.
      // Never clip an individual component and then add the clipped arrows.
      const vectors=s.components?[m.A,m.B]:[];
      const all=[...vectors,{x:m.ex,y:m.ey}];
      const common=.093;
      const longest=Math.max(...all.map(d=>Math.hypot(d.x,d.y)));
      // If all arrows would be hidden under P, zoom the entire vector set.
      let unit=longest?Math.max(common,40/longest):common;
      const tandem=s.components && m.A.y===0 && m.B.y===0 && m.A.x*m.B.x>0;
      for(const d of all) {
        if(d.x)unit=Math.min(unit,(d.x>0?780-x:x-20)/Math.abs(d.x));
        if(d.y)unit=Math.min(unit,(d.y>0?y-18:434-y)/Math.abs(d.y));
        const size=Math.hypot(d.x,d.y);
        if(!size)continue;
        // Stop before reaching another charge. Keep the plus/minus visible.
        for(const [xx,q] of [[240,s.a],[560,s.b]]){
          if(!q)continue;
          const along=((xx-x)*d.x-(225-y)*d.y)/size;
          const across=Math.abs((xx-x)*d.y+(225-y)*d.x)/size;
          if(along>34 && across<30)unit=Math.min(unit,(along-Math.sqrt(900-across*across))/size);
        }
      }
      const u=x+unit*m.ex,w=y-unit*m.ey;
      for(let i=0;i<vectors.length;i++) {
        const d=vectors[i],px=x+unit*d.x,py=y-unit*d.y,color=i===0?gold:violet;
        if(Math.hypot(px-x,py-y)<.01)continue;
        if(tandem) {
          // Two collinear contributions would otherwise hide one another.
          const shift=i===0?-25:25;
          line(x,y,x,y+shift,color,1.5,[3,4]);
          arrow(x,y+shift,px,py+shift,color,4,13);
        } else {
          line(px,py,u,w,color,1.8,[5,6]);
          arrow(x,y,px,py,color,4,13);
        }
      }
      arrow(x,y,u,w,aqua,6,17);
      if(m.E<1e-8)text("E = 0",x,y+36,aqua,19,"center",700,true);
      const forceAngle=Math.atan2(-m.fy,m.fx);
      // Keep the test force separately on the same compass to avoid covering E.
      const gx=s.x>19 && s.y>5 ? 92 : 708;
      box(gx-78,14,156,100,13,"#0d2336ef",grid);
      text("力 F = qE",gx,35,soft,16);
      if(m.F) {
        const dx=Math.cos(forceAngle)*30,dy=Math.sin(forceAngle)*30;
        arrow(gx-dx,76-dy,gx+dx,76+dy,ink,4,13);
        charge(gx-dx,76-dy,s.test,11);
      } else text("0",gx,76,ink,21);
      dot(x,y,11,night,aqua,3);dot(x,y,4,aqua);
      const dir=s.y>15?1:-1;
      text("P",x+(m.ex>0?-19:19),y+dir*19,aqua,19,"center",800,true);
      const hint=Math.abs(unit-common)>.000001 ? "矢印の倍率  ×"+number(unit/common,4) :
        tandem ? "重なる矢印を上下に移動" : "格子  10 cm";
      text(hint,s.x<0&&s.y<-16?780:20,431,soft,15,s.x<0&&s.y<-16?"right":"left",600,true);
    }

    function gauss() {
      const cx=242,cy=216,R=2.95*s.r, n=Math.sign(m.normal);
      const face="#58c8ff23",edge="#83ccff",color=hue(m.normal);
      const flow=(x,y,a,d=40)=>{
        if(!n)return;
        // Compress the range of lengths and reserve the chart for exact ratios.
        const relative=Math.sqrt(Math.abs(s.density)/3*(20/s.r)**m.exponent);
        d*=.43+1.12*relative/(1+relative);
        const dx=d*Math.cos(a)/2,dy=d*Math.sin(a)/2;
        arrow(x-n*dx,y-n*dy,x+n*dx,y+n*dy,gold,3.2,12);
      };
      if(s.shape==="point"){
        dot(cx,cy,R,face,edge,2.6);
        oval(cx,cy,R,R*.30,null,edge,1.5,[5,5]);
        oval(cx,cy,R*.35,R,null,edge,1.5,[5,5]);
        for(let i=0;i<12;i++) {
          const a=tau*i/12;
          flow(cx+R*Math.cos(a),cy+R*Math.sin(a),a,Math.min(42,R*.75));
        }
        const radius=Math.min(20,R*.36);
        charge(cx,cy,s.density,radius);
        line(cx+radius,cy,cx+R-9,cy,ink,1.6,[4,4]);
        if(R>53)text("r",cx+R*.57,cy-15,ink,18,"center",650,true);
      } else if(s.shape==="line") {
        const h=1.5*s.length,ey=Math.min(27,R*.33,h*.36);
        line(cx,23,cx,415,color,6);
        oval(cx,cy+h,R,ey,face,edge,2,[6,5]);
        box(cx-R,cy-h,2*R,2*h,0,face);
        for(const d of [-1,1]){
          line(cx+d*R,cy-h,cx+d*R,cy+h,edge,2.6);
          for(const f of [-.63,0,.63])flow(cx+d*R,cy+f*h,d<0?Math.PI:0,Math.min(55,R*.8));
        }
        oval(cx,cy-h,R,ey,face,edge,2.5);
        for(let y=42;y<415;y+=40)if(n)charge(cx,y,n,10);
        dimension(cx,cx+R,cy-h,"r",ink);
        const lx=cx-R-36;
        line(lx,cy-h,lx,cy+h,soft,1.4);
        tip(lx,cy-h,-Math.PI/2,soft,10);tip(lx,cy+h,Math.PI/2,soft,10);
        text("ℓ",lx,cy,ink,19,"center",700,true);
      } else {
        // Horizontal infinite sheet, cylindrical Gaussian surface, bases at ±r.
        const h=2.7*s.r, a=16*Math.sqrt(s.area),p=Math.min(42,h*.48),ey=Math.min(24,h*.29,a*.27);
        oval(cx,cy+h,a,ey,face,edge,2.4);
        box(cx-a,cy-h,2*a,2*h,0,face);
        path([[22,cy+p],[89,cy-p],[465,cy-p],[398,cy+p]],color,2,[],color+"52");
        for(let j=p<34?0:-1;j<=(p<34?0:1);j++)for(let i=-3;i<=3;i++)
          if(n)text(sign(n),cx+i*53-j*15,cy+j*24,color,20,"center",850,true);
        for(const d of [-1,1]){
          line(cx+d*a,cy-h,cx+d*a,cy+h,edge,2.4);
          for(const f of [-.67,0,.67])flow(cx+a*f,cy+d*h,d*Math.PI/2,Math.min(62,h*.83));
        }
        oval(cx,cy-h,a,ey,face,edge,2.4);
        const dx=cx+a+18;
        line(dx,cy-h,dx,cy,ink,1.5,[4,4]);
        text("r",dx+17,cy-Math.max(32,h*.63),ink,19,"center",700,true);
        if(h>50)text("S",cx+a*.35,cy-h-6,ink,18,"center",700,true);
      }
      text(n?({point:"球面全体",line:"円筒の側面だけ",sheet:"円筒の上下の底面だけ"})[s.shape]+"を通る":"電場は 0",cx,431,edge,17);
      line(482,23,482,434,grid,2);
      // Ratios, not cross-dimensional comparisons of Q, lambda, and sigma.
      text("距離と電場の強さ",637,50,ink,20);
      const ratio=2**(-m.exponent);
      for(const [i,f] of [1,ratio].entries()){
        const y=106+90*i;
        text((i===0?"r":"2r")+"  ·  "+s.r*(i+1)+" cm",510,y,soft,16,"left");
        box(510,y+21,244,20,5,"#233e52");
        if(n)box(510,y+21,244*f,20,5,gold);
        text(n?(i?["同じ","1/2","1/4"][m.exponent]:"基準"):"0",758,y,ink,17,"right");
        text(Number((m.E*f).toPrecision(3))+" N/C",508,y+60,ink,15,"left");
      }
      line(511,279,757,279,grid,1.4);
      text(s.shape==="point"?"4πr² Eₙ":s.shape==="line"?"2πrℓ Eₙ":"2S Eₙ",633,315,aqua,24);
      text("= "+(s.shape==="point"?"Q":s.shape==="line"?"λℓ":"σS")+" / ε₀",633,357,aqua,24);
      text(n===1?"外向きの電場":n===-1?"内向きの電場":"電場なし",633,411,gold,18);
    }

    function work() {
      const X=potentialX,Y=potentialY,ox=X(0),oy=Y(0);
      ctx.save();
      ctx.beginPath();ctx.rect(0,0,474,456);ctx.clip();
      for(const r of [10,15,20,25,30,35,40,45]) {
        if(!s.source)break;
        const R=r*6.85;
        const focus=s.a===r||s.b===r;
        oval(ox,oy,R,R,null,focus?hue(s.source):grid,focus?2:1.35,focus?[6,6]:[]);
      }
      line(ox,oy,460,oy,thin,1.2,[4,4]);
      line(ox,oy,ox,26,thin,1.2,[4,4]);
      for (const method of ["line","arc"]) {
        const route=[];
        for(let i=0;i<=160;i++){
          const [u,w]=M.route({...s,path:method},i/160);
          route.push([X(u),Y(w)]);
        }
        if(method!==s.path)path(route,thin,2,[5,6]);
        else {
          path(route,gold,3.3);
          for(const i of [43,118]){
            const [x,y]=route[i],p=route[i-1];
            tip(x,y,Math.atan2(y-p[1],x-p[0]),gold,11);
          }
        }
      }
      const ax=X(s.a/100),by=Y(s.b/100), px=X(m.x),py=Y(m.y);
      path([[ox,oy],[px,py]],soft,1.3,[4,5]);
      charge(ox,oy,s.source,23);
      text("Q",ox-33,oy+23,hue(s.source),18);
      const phi=Math.atan2(-m.force.y,m.force.x);
      if(m.force.x||m.force.y) {
        const outward=m.force.x*m.x+m.force.y*m.y>0;
        const length=Math.min(63,34+Math.hypot(m.force.x,m.force.y)*1.2e7,
          outward ? Math.min(460-px,py-10) : Math.max(0,Math.hypot(px-ox,py-oy)-24));
        arrow(px,py,px+length*Math.cos(phi),py+length*Math.sin(phi),aqua,4.6,13);
      }
      for(const [x,y] of [[ax,oy],[ox,by]])oval(x,y,19,19,null,gold,2.1,[5,4]);
      charge(px,py,s.test,14);
      text("A  "+s.a+" cm",ax,oy+43,ink,17,"center",700,true);
      text("B  "+s.b+" cm",ox-30,by,ink,17,"right",700,true,110);
      ctx.restore();
      line(478,22,478,434,grid,2);
      text("位置エネルギー  U",639,49,ink,19);
      const axis=219;
      line(506,axis,772,axis,soft,1.4);
      for (let i=-2;i<=2;i++) {
        const y=axis-i*62;
        if(i) line(515,y,762,y,grid,1.15,[4,5]);
        text((i>0?"+":"")+i,511,y,soft,14,"right");
      }
      // With |Q|<=4 nC, |q|<=3 nC, a,b>=10 cm this stays within ±2 µJ.
      for (const [i,u,c,t] of [[0,m.ua,gold,"A"],[1,m.up,aqua,"現在"],[2,m.ub,gold,"B"]]) {
        const x=561+79*i, d=u*1e6*62;
        if(d)box(x-18,axis-Math.max(d,0),36,Math.abs(d),3,c);
        dot(x,axis-d,4.5,c);
        text(t,x,372,c,16);
      }
      text("単位  µJ",758,78,soft,14,"right");
      text("電場の仕事   "+number(m.work*1e6,3)+" µJ",634,417,ink,17,"center",650,false,288);
    }

    function capacitor() {
      const [l,r]=capPos(s.gap),h=9.2*Math.sqrt(s.area),y=178,top=y-h,bottom=y+h;
      const grey=metal(0,top,0,bottom,["#f3f9ff","#91aebb","#edf4f9","#7591a0"]);
      const wire="#a5c5d1";
      dimension(l,r,top-12,"d = "+s.gap+" mm",ink);
      const tight=s.gap===1&&s.er>1;
      const countE=m.E?clamp(Math.ceil(Math.sqrt(m.E/1000)*3),1,Math.min(9,Math.floor(h/(tight?17:8)))):0;
      if(s.er>1){
        box(l+10,top,r-l-20,h*2,2,"#4268a867","#638fd0",1.5);
        const pol=m.Q?(tight?Math.max(1,countE-1):Math.min(7,Math.floor(h/10),Math.ceil(m.bound*1e9/4))):0;
        for(let i=0;i<pol;i++) {
          const yy=top+2*h*(tight?(countE===1?.26:(i+1)/countE):(i+.5)/pol);
          text("−",l+22,yy,blue,16);text("+",r-22,yy,red,16);
        }
      }
      const loop=[[l,y],[97,y],[97,385],[151,385]];
      path(loop,wire,4);line(213,385,384,385,wire,4);
      path([[416,385],[698,385],[698,y],[r,y]],wire,4);
      // The long line is the positive terminal, on the left.
      line(384,361,384,409,ink,5);line(416,372,416,398,ink,5);
      text("+",363,362,red,20);text("−",436,362,blue,20);
      text("電池  "+s.supply+" V",400,432,ink,18);
      line(151,385,207,s.connected?385:350,s.connected?aqua:gold,5);
      for(const x of [151,213])dot(x,385,6,night,ink,3);
      text(s.connected?"接続":"切断",179,426,s.connected?aqua:gold,18);
      for(const [x,d] of [[l,1],[r,-1]]){
        box(x-10,top,20,h*2,4,grey);
        box(x-7,top+3,14,h*2-6,3,m.Q?(d>0?"#b6382f":"#1e64b9"):"#5d7583");
        const count=m.Q?clamp(Math.ceil(8*Math.sqrt(m.sigma*1e9/40)),2,Math.floor(h/10)):0;
        for(let i=0;i<count;i++)text(sign(d),x,top+2*h*(i+.5)/count,ink,16,"center",700);
        text(m.Q?(d>0?"+":"−")+"Q":"0",x-d*(s.gap>=6?13:34),top-12,m.Q?hue(d):soft,17,"center",700,true);
      }
      const count=countE;
      const inset=s.gap===1?15:s.er>1?34:18;
      for(let j=0;j<count;j++){
        const yy=top+2*h*(tight&&count===1?.7:(j+.5)/count);
        arrow(l+inset,yy,r-inset,yy,gold,clamp(1.9+m.E/1500,2,5),12);
      }
      if(m.E&&s.gap>1)text("E",400,count%2?y-Math.min(19,h/count):y,gold,18,"center",750,true);
      text(s.er>1?"誘電体  εᵣ = "+s.er:"真空",400,bottom+23,soft,17);
      text("面積 S",90,74,soft,16);
      text(s.area+" cm²",90,105,ink,20);
      text(s.connected?"電圧一定":"電荷一定",712,72,aqua,18);
      text("極板間",712,103,soft,16);
      text(Number(m.V.toPrecision(3))+" V",712,132,ink,21,"center",720,true,123);
      // Electron indicators follow the wires only while charge is changing.
      if(v.pulse>0 && v.exchange && s.connected){
        const t=v.exchange>0?v.pulse:1-v.pulse;
        electronTrain([...loop,[213,385],[364,385]],t);
        electronTrain([[436,385],[698,385],[698,y],[r+13,y]],t);
      }
    }
    function electronTrain(points,t) {
      const parts=[];
      let len=0;
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[u,w]=points[i],size=Math.hypot(u-x,w-y);
        parts.push({x,y,u,w,size,start:len});len+=size;
      }
      for(let i=0;i<4;i++){
        const p=(t*1.54-i*.18)*len;
        const seg=parts.find(a=>p>=a.start && p<=a.start+a.size);
        if(!seg)continue;
        const a=(p-seg.start)/seg.size,cx=seg.x+(seg.u-seg.x)*a,cy=seg.y+(seg.w-seg.y)*a;
        dot(cx,cy,8.3,"#0962c1","#bde8ff",1.8);
        line(cx-3.8,cy,cx+3.8,cy,"white",2.4);
      }
    }

    function scope() {
      const stem=metal(388,0,412,0,["#9d6724","#f6cd64","#fff2bd","#d79a31","#a86c24"]);
      const brass=metal(0,80,0,116,["#fff0b4","#ffe697","#dea341","#906021"]);
      const glass=metal(202,0,598,0,["#8fbacf39","#447ca912","#1e486321","#60899a24","#acddf53b"]);
      const x=rodX(v.near),hand=462+(1-v.hand)*70;
      // A partially cut-away glass enclosure and the insulated support.
      box(192,418,416,18,7,"#28465c","#759bb4",1.7);
      box(208,155,384,262,31,glass,"#93b5ca",2);
      box(218,165,364,243,24,null,"#aad2ec44",2);
      line(228,209,228,359,"#ccf4ff80",3.5);
      line(575,294,575,375,"#ccf4ff44",2);
      box(356,131,88,37,7,metal(356,0,444,0,["#406581","#97c8d2","#355779"]),"#accad6",1.4);
      line(357,150,443,150,"#577888",3);
      box(390,108,20,130,5,stem);
      box(334,85,132,30,12,brass,"#ffd987",1.5);
      oval(400,87,64,9,"#ffdc83","#ffebb5",2);
      const theta=v.angle*Math.PI/180;
      const source=(v.leaves>0?red:blue);
      const ends=[];
      for(const d of [-1,1]){
        const dx=d*Math.sin(theta)*147,dy=Math.cos(theta)*147;
        const x0=400+d*5,y0=236;
        const p=[x0+dx,y0+dy];
        ends.push(p);
        line(x0,y0,...p,"#95601c",13);
        line(x0,y0,...p,"#ffd469",10);
        line(x0-2,y0,p[0]-2,p[1],"#fff2b4",3.3);
        if(s.show && Math.abs(v.leaves)>.0001) {
          const count=clamp(Math.ceil(Math.abs(v.leaves)*4),1,4);
          for(let j=0;j<count;j++) {
            const t=.30+.62*(j+1)/count;
            const tx=x0+t*dx+d*(10-5*Math.sin(theta)),ty=y0+t*dy;
            dot(tx,ty,10.2,night,source,1.6);
            text(sign(v.leaves),tx,ty,source,17,"center",800);
          }
        }
        if(v.angle>7) {
          const px=x0+dx*.84,py=y0+dy*.84+16;
          arrow(px,py,px+d*clamp(v.angle*.81,12,38),py,gold,3,11);
        }
      }
      dot(400,235,12,"#dfa645","#ffe39a",2);dot(400,235,5,"#8a5c2c");
      if(s.show && Math.abs(v.top)>.0001){
        const count=clamp(Math.ceil(Math.abs(v.top)*5),1,5);
        const shift=(400-12*(count-1)-350)*(1-v.near/100);
        for(let j=0;j<count;j++)charge(350+shift+24*j,98,v.top,10);
      }
      text("金属板",400,42,ink,17);
      line(400,56,400,73,thin,1.7);
      text("絶縁体",506,157,soft,15,"left",550,true);
      line(450,146,497,154,thin,1.6);
      text("金属棒",295,206,soft,16);
      line(339,206,380,206,thin,1.5);
      text("金属箔",104,308,gold,20);
      path([[139,330],[187,330],[ends[0][0],ends[0][1]]],gold,1.3,[3,5]);
      const c=hue(s.rod);
      const bg=s.rod>0?["#ffcdc4","#fa7765","#aa3025"]:["#bbdeff","#4a9cf4","#164592"];
      box(x-140,72,140,48,16,metal(0,72,0,120,bg),c,1.6);
      for(let i=0;i<5;i++)text(sign(s.rod),x-18-26*i,96,"#fff",22,"center",800);
      text((s.rod>0?"正":"負")+"の帯電棒",x-67,42,c,18);
      arrow(49,149,146,149,soft,2.5,10);
      tip(49,149,Math.PI,soft,10);
      text("棒を動かす",98,178,soft,15);
      // Finger and ground, separate from the movable rod.
      ctx.save();ctx.translate(hand,0);
      const skin=metal(0,62,0,133,["#ffdfbd","#ecad81","#b67561"]);
      ctx.beginPath();ctx.moveTo(244,65);ctx.lineTo(188,65);
      ctx.bezierCurveTo(160,59,142,65,118,76);
      ctx.lineTo(23,76);ctx.bezierCurveTo(-7,77,-11,109,15,115);
      ctx.lineTo(112,115);ctx.bezierCurveTo(137,136,188,142,235,129);
      ctx.lineTo(245,123);ctx.closePath();ctx.fillStyle=skin;ctx.fill();
      ctx.lineWidth=1.7;ctx.strokeStyle="#f7caac";ctx.stroke();
      box(11,82,33,20,9,"#ffdcc7","#ce8969",1.5);
      path([[72,99],[75,106],[71,113]],"#b16b54",1.7);
      path([[99,97],[94,104],[97,114]],"#b16b54",1.3);
      box(221,53,44,93,8,"#29588c","#7dacf5",2);
      line(237,57,237,141,"#78a5db",2);
      ctx.restore();
      text(s.ground?"指で接地中":"指を離した状態",665,32,s.ground?aqua:soft,17);
      path([[hand+240,144],[hand+240,186],[699,186],[699,247]],s.ground?aqua:thin,3);
      for(let i=0;i<3;i++)line(666+10*i,247+i*10,732-10*i,247+i*10,s.ground?aqua:thin,3);
      text("アース",699,298,s.ground?aqua:soft,17);
      if(s.show){
        charge(660,383,-1,11);
        text("電子",711,384,blue,17);
        if(v.pulse>0) {
          if(v.up){
            for(const end of ends) {
              const a=[end,[400,236],[400,100]];
              electronTrain(v.up>0?a:a.reverse(),v.pulse);
            }
          }
          if(v.inward){
            const a=[[699,247],[699,97],[416,97]];
            electronTrain(v.inward>0?a:a.reverse(),v.pulse);
          }
        }
      }
    }

    background();
    ({ "coulomb-force":force, "electric-field-lines":fields,
       "gauss-law":gauss, "electric-potential-work":work,
       "parallel-plate-capacitor":capacitor, "leaf-electroscope":scope })[id]();
  }

  // Hit-test in the same coordinate system. Every pointer action also has
  // an explicit control so it is usable with a keyboard or a small screen.
  function hit(id,s,x,y) {
    const near=(a,b,r=45)=>Math.hypot(a-x,b-y)<r;
    switch(id){
      case "coulomb-force":
        if(near(400-s.r*4.4,120)||near(400+s.r*4.4,120))return "r";
        break;
      case "electric-field-lines":
        if(near(fieldX(s.x),fieldY(s.y))||x>=63&&x<=737&&y>=28&&y<=421)return "P";
        break;
      case "electric-potential-work":
        if(near(potentialX(s.a/100),351))return "a";
        if(near(145,potentialY(s.b/100)))return "b";
        break;
      case "parallel-plate-capacitor":
        if(Math.abs(x-182)<55 && y>333)return "switch";
        if(capPos(s.gap).some(z=>Math.abs(x-z)<35) && y>43 && y<306)return "gap";
        break;
      case "leaf-electroscope":
        if(y>43&&y<145 && x>rodX(s.near)-145 && x<rodX(s.near)+20)return "near";
        if(y>46&&y<149&&x>=463)return "finger";
        break;
    }
    return "";
  }
  function position(key,s,x,y,delta) {
    if(key==="P")return {x:clamp(Math.round((x-400)/8),-40,40),y:clamp(Math.round((225-y)/8),-23,23)};
    if(key==="r")return {r:clamp(Math.round(Math.abs(400-x)/4.4),10,60)};
    if(key==="a")return {a:clamp(Math.round((x-145)/6.85),10,40)};
    if(key==="b")return {b:clamp(Math.round((351-y)/6.85),10,40)};
    if(key==="gap")return {gap:clamp(Math.round((Math.abs(400-x)-10)/21),1,10)};
    if(key==="near")return {near:clamp(Math.round(s.near+delta/1.66),0,100)};
    return {};
  }
  window.ElectroDraw={draw,hit,position};
})();
