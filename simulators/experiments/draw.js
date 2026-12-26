/* All apparatus share a 900 × 486 coordinate system. The camera projects world coordinates, not a bitmap. */
(() => {
  'use strict';
  const {ink,muted,grid,base,blue,hot,gold,green,pink,lilac,cyan,wire,dark,steel,
    sin,cos,tan,asin,acos,atan2,sqrt,hypot,abs,min,max,round,PI,tau,rad,seq,clamp,fmt,mix}=Lab;
  const font='"Hiragino Sans","Yu Gothic",system-ui,sans-serif';
  const V={
    add:(p,q)=>p.map((a,i)=>a+q[i]), sub:(p,q)=>p.map((a,i)=>a-q[i]), mul:(p,t)=>p.map(a=>a*t),
    dot:(p,q)=>p.reduce((a,b,i)=>a+b*q[i],0), cross:([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],
    unit:p=>p.map(a=>a/(hypot(...p)||1))
  };
  class Draw{
    constructor(ctx,opt={}){
      this.ctx=ctx;this.hidden=false;this.vectors=true;this.hits=[];this.camera={yaw:-.54,pitch:.40};Object.assign(this,opt);
      ctx.lineCap='round';ctx.lineJoin='round';ctx.textBaseline='middle';
    }
    stroke(fill,stroke,w){
      const c=this.ctx;
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke&&w){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
    }
    clear(){
      const c=this.ctx;c.fillStyle=base;c.fillRect(0,0,900,486);
      c.fillStyle='#223b50';c.beginPath();
      for(let x=9;x<=900;x+=22)for(let y=10;y<486;y+=22)c.rect(x,y,1.5,1.5);
      c.fill();this.hits.length=0;
    }
    path(pts,col=wire,w=2,fill=null,closed=false){
      if(!pts.length)return;const c=this.ctx;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);
      for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);
      if(closed)c.closePath();this.stroke(fill,col,w);
    }
    poly(pts,fill,col,w=2){this.path(pts,col,w,fill,true)}
    line(x,y,X,Y,col=wire,w=2){const c=this.ctx;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);this.stroke(null,col,w)}
    dash(x,y,X,Y,col=muted,w=1.6,d=7){this.dashed(()=>this.line(x,y,X,Y,col,w),d)}
    dashed(fn,n=7){const c=this.ctx;c.save();c.setLineDash([n,n*.8]);fn();c.restore()}
    rect(x,y,w,h,fill=dark,col=null,width=2,r=5){
      const c=this.ctx;c.beginPath();if(r&&c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
      this.stroke(fill,col,width);
    }
    circle(x,y,r,fill=wire,col=null,w=2){
      const c=this.ctx;c.beginPath();c.arc(x,y,max(0,r),0,tau);this.stroke(fill,col,w);
    }
    ellipse(x,y,rx,ry,fill=null,col=wire,w=2,a=0){
      const c=this.ctx;c.beginPath();c.ellipse(x,y,abs(rx),abs(ry),a,0,tau);this.stroke(fill,col,w);
    }
    arc(x,y,r,start,end,col=wire,w=2,reverse=false){
      const c=this.ctx;c.beginPath();c.arc(x,y,abs(r),start,end,reverse);this.stroke(null,col,w);
    }
    arrow(x,y,X,Y,col=gold,w=3.2,head=11){
      const l=hypot(X-x,Y-y);if(l<.8)return;
      const u=(X-x)/l,v=(Y-y)/l,h=min(l*.74,head),b=h*.51;
      this.line(x,y,X-u*h*.66,Y-v*h*.66,col,w);
      this.poly([[X,Y],[X-u*h-v*b,Y-v*h+u*b],[X-u*h+v*b,Y-v*h-u*b]],col,null,0);
    }
    vec(...a){if(this.vectors)this.arrow(...a)}
    dim(x,y,X,Y,label,col=muted,offset=-17,size=18){
      const a=atan2(Y-y,X-x);
      this.arrow(x,y,X,Y,col,1.8,9);this.arrow(X,Y,x,y,col,1.8,9);
      this.text(label,(x+X)/2-sin(a)*offset,(y+Y)/2+cos(a)*offset,col,size);
    }
    scaleText(...args){
      // A hidden numerical readout should never hide the scale of an instrument.
      const prev=this.hidden;this.hidden=false;
      try{this.text(...args)}finally{this.hidden=prev}
    }
    text(str,x,y,col=ink,size=20,align='center',limit=0,weight=650){
      const c=this.ctx;
      if(this.hidden&&/[0-9]/.test(str))str=String(str).replace(/[+−-]?\d+(\.\d+)?(e[+-]?\d+)?/g,'？');
      c.fillStyle=col;c.font=weight+' '+size+'px '+font;c.textAlign=align;
      const room=align==='center'?2*min(x,900-x):align==='right'?x:900-x;
      const w=limit||(room>24?room-8:900);
      c.fillText(str,x,y,max(1,w));
    }
    tag(str,x,y,col=ink,size=19,maxW=240){
      const c=this.ctx;c.font='650 '+size+'px '+font;
      let w=min(maxW,c.measureText(str).width+22);x=clamp(x,w/2+4,896-w/2);
      this.rect(x-w/2,y-size*.83,w,size*1.68,'#081928f0',null,0,7);
      this.text(str,x,y,col,size,'center',w-12);
    }
    grad(x,y,X,Y,cols){
      let g=this.ctx.createLinearGradient(x,y,X,Y);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g
    }
    ball(x,y,r=15,col=blue){
      if(r<1)return;const c=this.ctx,g=c.createRadialGradient(x-.3*r,y-.35*r,r*.02,x,y,r*1.07);
      g.addColorStop(0,'#ffffff');g.addColorStop(.37,col);g.addColorStop(.72,col);g.addColorStop(1,'#163348');
      this.circle(x,y,r,g,col,1.2);
    }
    save(fn){const c=this.ctx;c.save();fn();c.restore()}
    local(x,y,a,fn){this.save(()=>{this.ctx.translate(x,y);this.ctx.rotate(a);fn()})}
    clip(x,y,w,h,fn){this.save(()=>{this.ctx.beginPath();this.ctx.rect(x,y,w,h);this.ctx.clip();fn()})}
    fade(alpha,fn){this.save(()=>{this.ctx.globalAlpha*=alpha;fn()})}
    handle(x,y,move,r=24,label=''){
      this.hits.push({x,y,r,move,label});this.dashed(()=>this.circle(x,y,r*.77,null,ink,1.6),4);
    }
    zone(x,y,w,h,move,label=''){this.hits.push({x,y,w,h,move,label})}
    floor(x,y,w,col=steel){this.line(x,y,x+w,y,wire,3);for(let i=8;i<w;i+=13)this.line(x+i,y+2,x+i-6,y+10,col,2)}
    cart(x,y,w=84,col=blue,label=''){
      const h=w*.4,r=w*.105;
      this.rect(x-w/2,y-h-1.6*r,w,h,this.grad(0,y-h-r*1.6,0,y-r,[col,'#1a415d']),col,2,6);
      for(let sign of [-1,1]){
        this.circle(x+sign*w*.31,y-r,r,dark,wire,2);this.circle(x+sign*w*.31,y-r,r*.4,col)
      }
      if(label)this.text(label,x,y-h*.5-r*1.6,ink,18,'center',w-6)
    }
    spring(x,y,X,Y,col=wire,n=10,a=10,w=3){
      const L=hypot(X-x,Y-y);if(L<1)return;
      this.local(x,y,atan2(Y-y,X-x),()=>this.path([[0,0],[L*.1,0],...seq(2*n,(i)=>[L*(.1+.8*(i+.5)/(2*n)),i%2?a:-a]),[L*.9,0],[L,0]],col,w))
    }
    ruler(x,y,X,Y,lim,step,unit='',start=0,col=muted,every=5,side=1){
      const l=hypot(X-x,Y-y),u=(X-x)/l,v=(Y-y)/l;
      this.line(x,y,X,Y,col,1.8);
      for(let i=0;i<=round(abs((lim-start)/step));i++){
        const a=abs(i*step/(lim-start)),b=i%every===0?13:7,xx=mix(x,X,a),yy=mix(y,Y,a);
        this.line(xx,yy,xx-side*b*v,yy+side*b*u,col,1.6);
        if(b===13)this.scaleText(fmt(mix(start,lim,a),3),xx-side*30*v,yy+side*30*u,col,16);
      }
      if(unit)this.text(unit,X+u*21-v*side*16,Y+v*21+u*side*16,col,16)
    }
    gauge(x,y,r,f,label,unit,col=gold,lo=0,hi=1){
      const p=(a,b)=>[x+b*cos(a),y+b*sin(a)];
      const sa=PI*1.16,da=PI*.68;
      this.rect(x-1.21*r,y-1.12*r,2.42*r,1.4*r,'#e9f1f5',steel,3,10);
      this.arc(x,y,r*.9,sa,sa+da,dark,1.5);
      for(let i=0;i<=20;i++){
        const a=sa+i/20*da;
        this.line(...p(a,r*.9),...p(a,r*(i%5?.84:.79)),dark,1.7);
        if(i%10===0)this.scaleText(fmt(mix(lo,hi,i/20),abs(hi-lo)>30?1:3),...p(a,r*.66),base,min(16,r*.16),'center',r*.53);
      }
      this.text(label+' '+unit,x,y-r*.23,base,min(18,r*.17),'center',r*1.55);
      this.line(x,y,...p(sa+da*clamp(f),r*.96),'#cf3339',3.2);this.circle(x,y,7,steel,base)
    }
    bar(x,y,w,h,f,label,col=blue,txt=''){
      this.rect(x,y,w,h,'#253f54');if(f>0)this.rect(x,y,w*clamp(f),h,col);
      this.text(label,x,y-18,ink,18,'left',w*.7);if(txt!=='')this.text(txt,x+w,y-18,col,18,'right',w*.55)
    }
    chart(x,y,w,h,x0,x1,y0,y1,xname='',yname='',opt={}){
      if(!(x1>x0))x1=x0+1;if(!(y1>y0))y1=y0+1;
      const X=a=>x+(a-x0)*w/(x1-x0),Y=b=>y+h-(b-y0)*h/(y1-y0);
      this.rect(x,y,w,h,'#091b2adb',grid,1.4,2);
      const nx=opt.nx??4,ny=opt.ny??(h<120?2:4);
      const tick=(v,step)=>fmt(v,clamp(1-Math.floor(Math.log10(step)),0,4));
      for(let i=0;i<=nx;i++){
        const a=mix(x0,x1,i/nx);
        this.line(X(a),y,X(a),y+h,grid,1.2);
        if(opt.xt!==false)this.scaleText(tick(a,(x1-x0)/nx),X(a),y+h+18,muted,16,'center',max(36,w/nx-3))
      }
      for(let i=0;i<=ny;i++){
        const b=mix(y0,y1,i/ny);
        this.line(x,Y(b),x+w,Y(b),grid,1.2);
        if(opt.yt!==false)this.scaleText(tick(b,(y1-y0)/ny),x-8,Y(b),muted,16,'right',min(65,x-10))
      }
      this.line(x,Y(clamp(0,y0,y1)),x+w,Y(clamp(0,y0,y1)),steel,1.8);
      this.line(X(clamp(0,x0,x1)),y,X(clamp(0,x0,x1)),y+h,steel,1.8);
      if(yname)this.text(yname,x,y-23,opt.col||ink,19,'left',w);
      if(xname)this.text(xname,x+w,y+h+(opt.xt===false?18:43),muted,17,'right',w);
      const clip=fn=>this.clip(x-2,y-2,w+4,h+4,fn);
      const data=(pairs,col=blue,stroke=3,fill=null)=>clip(()=>this.path(pairs.map(([a,b])=>[X(a),Y(b)]),col,stroke,fill));
      const plot=(fn,col=blue,stroke=3,a=x0,b=x1,n=160)=>data(seq(n+1,i=>{const v=mix(a,b,i/n);return [v,fn(v)]}),col,stroke);
      const point=(a,b,col=gold,r=6)=>{if(a>=x0-1e-6&&a<=x1+1e-6&&b>=y0-1e-6&&b<=y1+1e-6)this.circle(X(a),Y(b),r,col,dark,1.8)};
      const mark=(a,b,col=gold)=>{if(a>=x0&&a<=x1){this.dash(X(a),y,X(a),y+h,col);point(a,b,col)}};
      const area=(fn,a,b,fill=blue+'44',base=0)=>clip(()=>this.poly([[X(a),Y(base)],...seq(121,i=>[X(mix(a,b,i/120)),Y(fn(mix(a,b,i/120)))]),[X(b),Y(base)]],fill,null,0));
      return {X,Y,data,plot,point,mark,clip,area,x,y,w,h,x0,x1,y0,y1}
    }
    // Fit the whole volume of the apparatus, not just the current position of a moving part.
    framed(x,y,w,h,points,limit=Infinity){
      const v=this.view(0,0,1),qs=points.map(q=>v.p(q)),xs=qs.map(q=>q[0]),ys=qs.map(q=>q[1]);
      const l=min(...xs),r=max(...xs),t=min(...ys),b=max(...ys),k=min(limit,w/max(.0001,r-l),h/max(.0001,b-t));
      return this.view(x+w/2-(l+r)*k*.5,y+h/2-(t+b)*k*.5,k);
    }
    view(x=450,y=247,k=130){
      const {yaw:a,pitch:b}=this.camera;
      const U=[cos(a),0,-sin(a)],W=[sin(a)*cos(b),sin(b),cos(a)*cos(b)],H=V.cross(W,U);
      const p=q=>[x+k*V.dot(q,U),y-k*V.dot(q,H)];
      const line=(q,r,...args)=>this.line(...p(q),...p(r),...args);
      const arrow=(q,r,...args)=>this.arrow(...p(q),...p(r),...args);
      const path=(qs,...args)=>this.path(qs.map(p),...args);
      const poly=(qs,...args)=>this.poly(qs.map(p),...args);
      const depth=q=>V.dot(q,W);
      const sorted=qs=>qs.slice().sort((s,t)=>depth(s)-depth(t));
      const label=(s,q,col=ink,size=18)=>this.text(s,...p(q),col,size);
      const axes=(q=[0,0,0],l=1,labels=['x','y','z'])=>labels.forEach((s,i)=>{
        const end=f=>V.add(q,seq(3,j=>i===j?l*f:0));arrow(q,end(1),muted,2);label(s,end(1.15),muted);
      });
      const ring=(q,r,i=1,n=72)=>seq(n+1,j=>{let t=tau*j/n;return V.add(q,[[0,r*cos(t),r*sin(t)],[r*cos(t),0,r*sin(t)],[r*cos(t),r*sin(t),0]][i])});
      const box=(q,r,fill=blue,alpha=.32)=>{
        const pts=seq(8,i=>q.map((v,j)=>i&(1<<j)?r[j]:v));
        const faces=[[0,1,3,2],[4,5,7,6],[0,4,5,1],[2,6,7,3],[0,2,6,4],[1,3,7,5]].map(f=>f.map(i=>pts[i]));
        const z=f=>f.reduce((a,b)=>a+depth(b),0);
        faces.sort((a,b)=>z(a)-z(b)).forEach((f,i)=>{this.fade(alpha*(i+1)/6,()=>poly(f,fill,null));this.fade(i>2?.88:.38,()=>path(f,fill,1.9,null,true))})
      };
      return {p,k,U,H,W,line,path,arrow,depth,sorted,label,poly,axes,ring,box};
    }
  }
  Object.assign(Lab,{Draw,V});
})();
