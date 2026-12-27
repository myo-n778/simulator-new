/* 波動　波形・音・光・干渉・回折 */
(() => {
'use strict';
const {lab,r,c,action,seq,fmt,solve,random,clamp,mix,V,ink,muted,grid,base,blue,hot,gold,green,pink,lilac,cyan,wire,dark,steel,
  sin,cos,tan,asin,acos,atan2,sqrt,hypot,abs,min,max,exp,log,floor,round,pow,PI,tau,rad,g}=Lab;

const sound=r('c','音速',320,360,1,340,'m/s');
function speaker(d,x,y,flip=1,col=blue){
  d.rect(x-13,y-15,26,30,steel,wire,2,3);d.poly([[x,y-13],[x+flip*24,y-27],[x+flip*24,y+27],[x,y+13]],col,wire);
  for(let i=0;i<2;i++)d.arc(x+flip*10,y,23+i*8,(flip>0?0:PI)-.52,(flip>0?0:PI)+.52,col,2)
}
function mic(d,x,y,col=gold){
 d.line(x,y,x,y+38,wire,5);d.line(x-15,y+38,x+15,y+38,wire,4);d.rect(x-10,y-16,20,32,col,ink,2,9);
 for(let j=-7;j<10;j+=5)d.line(x-5,y+j,x+5,y+j,base,1.4)
}
function beam(d,x,y,X,Y,col=gold,w=2.3){
  d.line(x,y,X,Y,col,w);d.arrow(mix(x,X,.42),mix(y,Y,.42),mix(x,X,.58),mix(y,Y,.58),col,w,10);
}
function light(n){
 const h=n<450?270-(n-390)*.7:n<490?228-(n-450)*1.16:n<550?181-(n-490)*1.17:n<600?111-(n-550)*1.78:max(0,22-(n-600)*.39);
 return 'hsl('+h+' 95% 65%)'
}
function tone(s,u){
  if(!window.AudioContext&&!window.webkitAudioContext){u.toast('このブラウザでは発音を利用できません。');return}
  const ctx=u.audio??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume();
  const g=ctx.createGain(),at=ctx.currentTime;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.09,at+.035);
  g.gain.setValueAtTime(.09,at+1.1);g.gain.linearRampToValueAtTime(0,at+1.2);g.connect(ctx.destination);
  const a=[1,s.b,s.d,s.e];a.forEach((amp,i)=>{
    if(!amp)return;const o=ctx.createOscillator(),v=ctx.createGain();o.frequency.value=(i+1)*s.f;v.gain.value=amp/4;
    o.connect(v);v.connect(g);o.start(at);o.stop(at+1.23)
  });
}
lab('W01','波形の一点は、次の瞬間に上がる？ 下がる？',[
 c('dir','波が進む向き','右向き|左向き'),r('x','観測点',0,8,.05,3,'m'),r('A','振幅',.1,1,.1,.7,'m'),r('L','波長',1,5,.1,3,'m'),r('f','振動数',.5,2,.1,1,'Hz')
],{
 len:4,continuous:true,pace:.35,trace:true,vec:true,hint:'上の波形を押して観測点を移動',
 init(s,u){u.data.offset=0},
 adjust(s,key,u,prev){if(key==='dir'&&s.dir!==prev.dir)u.data.offset+=(s.dir?-2:2)*s.f*u.t},
 presets:[['右向き・同じ形',(s,u)=>{u.data.offset=0;u.set({dir:0},0,false);u.data.offset=0;u.render()}],['左向き・同じ形',(s,u)=>{u.set({dir:1},0,false);u.data.offset=0;u.render()}],['1周期を観察',{},0,true]],
 formula:'y = A sin[2π(x/λ ∓ ft + φ)]　　媒質の速度 = ∓ fλ ∂y/∂x',
 note:'進行方向を切り替えると、その瞬間の波形が連続するよう位相を合わせ直します。下の図は現在の進行方向を仮定して描き直したものです。',
 quiz:['山に向かう右上がりの部分を、右向きの波が通過中です。媒質は？','下向きに動く','上向きに動く','波形全体を右にずらすと、固定した点には左の低い部分が来ます。'],
 task:['波の伝わる速さを求めよう。',2,'媒質の上下速度と区別し、波長と振動数を掛けます。'],
 run({dir,x,A,L,f},t,u){
   const sign=dir?-1:1,phase=(y,q)=>tau*(y/L-sign*f*q+u.data.offset),F=(y,q)=>A*sin(phase(y,q)),v=-sign*tau*f*A*cos(phase(x,t));
   return {v:[['観測点の変位',F(x,t),'m'],['媒質の速度',v,'m/s'],['波の速さ',f*L,'m/s'],['周期',1/f,'s']],
    status:abs(v)<.01?'山か谷です。一瞬だけ上下の動きが止まります。':'黄の点は今、'+(v>0?'上':'下')+'向きに動きます。横方向の波の進行と区別しましょう。',
    draw(d,u){
      const z=d.chart(84,53,743,132,0,8,-1.1,1.1,'位置 x (m)','同じ時刻の波形  y (m)',{nx:8,ny:2,col:blue});
      z.plot(a=>F(a,t),blue,3.5,0,8,320);
      if(d.trace)d.dashed(()=>z.plot(a=>F(a,t+.09/f),muted,2));
      const X=z.X(x),Y=z.Y(F(x,t));z.mark(x,F(x,t));d.vec(X,Y,X,Y-v/(tau*f)*51,hot,4);d.circle(X,Y,7,gold);
      d.arrow(666-sign*54,28,666+sign*54,28,blue,4);d.text('進行方向',552,28,blue,17);
      d.zone(69,41,773,162,(i,j)=>u.set({x:8*(i-84)/743}));
      const from=max(0,t-4),w=d.chart(84,285,743,133,from,from+4,-1.1,1.1,'時刻 t (s)','観測点の時間変化  y (m)',{ny:2,col:gold});
      d.fade(.35,()=>w.plot(q=>F(x,q),gold,2,from,from+4,300));w.plot(q=>F(x,q),gold,3.3,from,t,240);w.mark(t,F(x,t));
      if(d.trace)d.text('破線は少し後の波形',491,218,muted,16)
    }}
 }
});
lab('W02','重なって消えたパルスは、その後どうなる？',[
 c('sg','右から来るパルス','山|谷',1),r('a','左から来る振幅',.2,1,.1,.8,'m'),r('b','右から来る振幅',.2,1,.1,.8,'m'),r('v','伝わる速さ',.5,2,.1,1,'m/s')
],{
 len:s=>8/s.v,pace:1,start:3.3,vec:true,trace:true,
 presets:[['山と山',{sg:0}],['山と谷',{sg:1}],['ぴったり重ねる',{},s=>4/s.v],['すれ違った後',{},s=>6.4/s.v]],
 formula:'y合成(x,t) = y₁(x,t) + y₂(x,t)',
 note:'同じ均一な弦上に、滑らかな余弦形のパルスを反対向きに送ります。反射・散逸のない線形波です。上下の図で縦軸の縮尺が異なります。',
 quiz:['同じ大きさの山と谷が重なり、一瞬まっすぐになった直後は？','元の形ですれ違う','永久に消える','変位が相殺しても、媒質の運動までなくなるわけではありません。'],
 task:['完全に重なった瞬間の中心の合成変位を求めよう。',2,'谷を負として2つの振幅を符号付きで加えます。'],
 run({sg,a,b,v},t){
   const f=q=>abs(q)>1.25?0:.5*(1+cos(q*PI/1.25)),x=1+v*t,k=sg?-b:b,A=q=>a*f(q-x),B=q=>k*f(q-(10-x));
   return {v:[['中央の変位',A(5)+B(5),'m'],['中心間距離',abs(10-2*x),'m'],['重ねたときの変位',a+k,'m'],['重なる時刻',4/v,'s']],
    status:abs(x-5)<.03?'2つの中心が一致しました。変位を符号付きで加えてください。':x<5?'青と橙のパルスが近づきます。黄は実際に観察できる合成波です。':'すれ違った後も、元のパルスがそれぞれの向きに進みます。',
    draw(d){
      const q=d.chart(83,67,739,119,0,10,-1,1,'位置 (m)','それぞれの変位 (m)',{nx:5,ny:2});
      q.plot(A,blue,3.5);q.plot(B,hot,3.5);
      d.vec(q.X(x)-34,40,q.X(x)+34,40,blue);d.vec(q.X(10-x)+34,219,q.X(10-x)-34,219,hot);
      const z=d.chart(83,285,739,133,0,10,-2,2,'位置 (m)','合成変位 (m)',{nx:5,ny:2});
      if(d.trace)d.dashed(()=>{z.plot(A,blue,1.7);z.plot(B,hot,1.7)});
      z.plot(q=>A(q)+B(q),gold,4);z.mark(5,A(5)+B(5))
    }}
 }
});
// Linear shallow-water equation on a square grid, with no normal flux at rigid walls.
// Time-symmetric interior update, absorbing sponge at the edge. dt < dx / (sqrt(2) cmax).
function ripple(s,t,u){
  const NX=128,NZ=82,N=NX*NZ,dx=.0125,dt=.0075,g=9.8,c=sqrt(g*s.h*.001),k=dt*dt/(dx*dx);
  const mask=(x,z)=>s.mode===1?abs(x-56)<=1&&abs(z-41)>s.gap/2:s.mode===2?abs(x-71-.47*(z-41))<=1.5&&z>10&&z<72:false;
  const uid=[s.mode,s.h,s.sh,s.gap,s.f,s.angle].join('/'),frame=round(t/dt);
  let a=u.data.ripple;
  if(!a||a.key!==uid){
    const sp=new Float32Array(N),damp=new Float32Array(N);
    for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){
      const i=x+NX*z;sp[i]=mask(x,z)?0:g*.001*(s.mode===0&&x>62?s.sh:s.h);
      const edge=min(x,NX-x-1,z,NZ-z-1);
      damp[i]=.0015+.17*max(0,1-edge/11)**2
    }
    // 水深と障害物から決まる4方向の係数は時刻に依存しない。
    const edges=new Float64Array(4*N);
    for(let i=NX+1;i<N-NX-1;i++){
      if(!sp[i])continue;
      const j=4*i;
      if(sp[i-1])edges[j]=.5*(sp[i-1]+sp[i]);
      if(sp[i+1])edges[j+1]=.5*(sp[i+1]+sp[i]);
      if(sp[i-NX])edges[j+2]=.5*(sp[i-NX]+sp[i]);
      if(sp[i+NX])edges[j+3]=.5*(sp[i+NX]+sp[i]);
    }
    a=u.data.ripple={key:uid,step:0,y:new Float32Array(N),prev:new Float32Array(N),sp,damp,edges,saved:[],stride:200}
  }
  // バーを戻しても毎回0秒から計算し直さない。復元用に最大16組の連続した2時刻を保持する。
  let checkpoint;
  for(const saved of a.saved)if(saved.step<=frame)checkpoint=saved;
  if(a.step>frame||checkpoint?.step>a.step){
    a.step=checkpoint?.step||0;
    if(checkpoint){a.y.set(checkpoint.y);a.prev.set(checkpoint.prev)}
    else{a.y.fill(0);a.prev.fill(0)}
  }
  const {sp,damp,edges}=a;
  while(a.step<frame){
    const y=a.y,next=a.prev,q=++a.step*dt;
    for(let z=1;z<NZ-1;z++)for(let x=1;x<NX-1;x++){
      const i=x+z*NX,v=y[i],j=4*i;
      const flux=edges[j]*(y[i-1]-v)+edges[j+1]*(y[i+1]-v)
                +edges[j+2]*(y[i-NX]-v)+edges[j+3]*(y[i+NX]-v);
      const loss=damp[i];next[i]=(2-loss)*v-(1-loss)*next[i]+k*flux;
      if(x===11&&z>4&&z<NZ-5)next[i]=sin(tau*s.f*(q-(z-41)*dx*sin(s.angle*rad)/c))*min(1,q*4)*min(1,(z-4)/7,(NZ-5-z)/7)
    }
    a.prev=y;a.y=next;
    if(a.step%a.stride===0&&a.step>(a.saved.at(-1)?.step||0)){
      a.saved.push({step:a.step,y:a.y.slice(),prev:a.prev.slice()});
      if(a.saved.length===16){
        a.stride*=2;
        a.saved=a.saved.filter(p=>p.step%a.stride===0);
      }
    }
  }
  return {NX,NZ,y:a.y,sp,c}
}
lab('W03','境界や障害物で、水面の波はどう変わる？',[
 c('mode','水槽に置くもの','浅い領域|すき間|反射板'),r('h','深い側の水深',10,28,1,20,'mm'),r('sh','浅い側の水深',3,9,1,5,'mm'),r('gap','すき間の幅',4,32,2,10,'目盛'),r('f','振動数',1,3,.25,2,'Hz'),r('angle','入射方向',-32,32,1,18,'°')
],{
 len:8,continuous:true,start:3.8,pace:.65,pitch:.88,yaw:-.28,trace:true,
 disable:(s,k)=>k==='sh'&&s.mode!==0||k==='gap'&&s.mode!==1,
 presets:[['屈折',{mode:0,angle:24},4.8],['回折',{mode:1,gap:6,angle:0},4],['反射',{mode:2,angle:0},3],['波を出す',{},0,true]],
 formula:'浅水波近似 v = √(gh)　　λ = v/f　　sinθ₁/v₁ = sinθ₂/v₂',
 note:'小振幅・長波長を仮定した線形浅水波の有限差分モデル。格子幅1.25 cm、刻み0.0075秒。水面の高さを強調し、障害物は反射端、外周は吸収層にしています。波長の短い条件は格子分散の影響を受けます。すき間の幅は格子の目盛数です。',
 quiz:['同じ振動数で水深が4分の1の場所に入ると、浅水波の波長は？','半分',['同じ','4分の1'],'境界でも振動数は変わらず、波の速さが半分になります。'],
 task:['入射波の波長を求めよう。g = 9.8 m/s² とする。',1,'水深を m に直して √(gh) を求め、振動数で割ります。'],
 run(s,t,u){
   const {NX,NZ,y,sp,c}=ripple(s,t,u),c2=s.mode?c:sqrt(g*s.sh*.001);
   return {v:[['入射側の速さ',c,'m/s',3],['入射波長',100*c/s.f,'cm',2],['通過側の波長',100*c2/s.f,'cm',2],['格子幅',1.25,'cm']],
    status:['深い所から浅い所へ進むと波面の間隔が狭まり、進行方向は境界の法線側へ曲がります。','すき間の幅を波長より小さくすると、すき間の後ろへ大きく回り込みます。','斜めの反射板から戻る波と入射波が重なります。'][s.mode],
    draw(d){
      const v=d.framed(35,37,828,397,seq(8,i=>[i&1?63:-63,i&2?10:-10,i&4?40:-40]),5.2),pt=(i,j)=>[i-64,5*y[j*NX+i],j-41],id=(i,j)=>i+j*NX;
      const order=seq(39,k=>v.W[2]>=0?1+2*k:77-2*k);
      for(const j of order){
        for(let k=0;k<62;k++){
          const i=v.W[0]>=0?1+2*k:123-2*k,z=id(i,j),wall=!sp[z],val=clamp(.5+.32*y[z]);
          const col=wall?'#efb05c':'hsl('+(s.mode===0&&i>62?177:204)+' 73% '+(16+58*val)+'%)';
          v.poly([pt(i,j),pt(i+2,j),pt(i+2,j+2),pt(i,j+2)],col,col,.8)
        }
      }
      if(s.mode===0){v.line([-1,9,-40],[-1,9,39],gold,2.5);if(d.trace)v.line([-52,7,0],[54,7,0],wire,1.8)}
      else if(s.mode===1){for(const side of [-1,1])v.box([-9,0,side*39],[-7,8,side*s.gap/2],gold,.94)}
      else v.line([-7,7,-31],[21,7,31],gold,7);
      if(d.trace)for(let j=5;j<78;j+=8)d.fade(.32,()=>v.path(seq(123,i=>pt(i+2,j)),wire,1));
      d.tag('波源',74,67,blue,18,88);d.tag(['浅い領域','すき間','反射板'][s.mode],797,54,gold,18,145);
      d.text('山',44,441,cyan,18);d.rect(66,432,123,17,d.grad(66,432,190,432,['#7de0ff','#103650']));d.text('谷',213,441,muted,18)
    }}
 }
});
lab('W04','隣り合う共鳴位置から、音速を求めよう',[
 r('f','音源の振動数',90,700,.01,340,'Hz'),r('L','空気柱の長さ',2,305,.01,75,'cm'),r('r','内半径',.5,5,.1,2.5,'cm'),c('corr','開口端補正','なし|0.61 × 内半径',1),sound,
 action('第1共鳴へ',(s,u)=>u.set({L:100*s.c/(4*s.f)-.61*s.r*s.corr})),action('第2共鳴へ',(s,u)=>u.set({L:300*s.c/(4*s.f)-.61*s.r*s.corr})),
 action('基本振動に合わせる',(s,u)=>{
   const f=25*s.c/(s.L+.61*s.r*s.corr);
   if(f<90||f>700){u.toast('この長さの基本振動数は '+fmt(f,2)+' Hz で、音源の範囲外です。');return}
   u.set({f},0,true)
 })
],{
 len:s=>4/s.f,start:.0004,pace:s=>.55/s.f,precision:5,continuous:true,trace:true,axes:['空気柱の長さ','応答の大きさ'],
 hint:'左の水面をドラッグ ・ 分子の振動はスロー表示',
 presets:[['85 cm・補正なし',{L:85,f:100,c:340,corr:0,r:2.5}],['85 cm・補正あり',{L:85,f:98.24,c:340,corr:1,r:2.5}]],
 formula:'Lₙ + δ = (2n − 1)λ/4　　δ = 0 または 0.61r　　c = 2f(L₂ − L₁)',
 note:'閉端は水面、右端だけが開口です。水柱を横向きに展開して描きます。変位の腹は補正時に管口の外へ移ります。実際の振動数に対し、通常再生では1秒に0.55往復します。応答曲線の幅は観察用です。',
 quiz:['補正量が第1共鳴と第2共鳴で等しいとき、位置の差は？','半波長','半波長に補正を加えたもの','差を取ると共通の補正量が消えます。'],
 task:['この長さの管の基本振動数を求めよう。',3,'管の長さに開口端1個分の補正を加え、音速をその4倍で割ります。'],
 run({L,f,r,c,corr},t){
   const dL=corr*.61*r,a=25*c/f-dL,b=75*c/f-dL,K=tau*f/(100*c),amp=x=>1/sqrt(1+110*cos(K*(x+dL))**2),A=amp(L);
   return {v:[['応答の大きさ',A,'',3],['第1共鳴',a,'cm',3],['第2共鳴',b,'cm',3],['基本振動数',25*c/(L+dL),'Hz',2]],
    extra:[['共鳴間隔',b-a,'cm'],['間隔からの音速',2*f*(b-a)*.01,'m/s']],
    status:'閉端は変位の節です。'+(corr?'共鳴時の等価な腹は管口の '+fmt(dL,3)+' cm 外です。':'共鳴時は管口が変位の腹です。')+' 共鳴間隔は '+fmt(b-a)+' cm です。',
    draw(d,u){
      const span=min(315,max(1.16*L,b*1.16,28)),k=669/span,X=774-L*k,y=135;
      d.rect(45,78,X-45,113,'#205778',null,0,0);
      for(const Y of [77,193])d.line(45,Y,774,Y,wire,5);d.line(X,78,X,192,cyan,5);
      d.text('水面',min(X,708),42,cyan,18);d.text('開口端',803,42,ink,18);speaker(d,851,y,-1);
      const real=q=>X+k*q,disp=q=>A*sin(K*q),scale=min(42,17/(K/k));
      const count=clamp(round((774-X)/12),1,65);
      for(let i=0;i<=count;i++){
        const q=i*L/count,z=real(q)+min(5,scale*.17)*disp(q)*sin(tau*f*t);
        for(let j=-2;j<=2;j++)d.circle(z,y+16*j,2.8,i===count?gold:blue);
      }
      if(d.trace){
        d.path(seq(230,i=>{const q=(L+dL)*i/229;return [real(q),y-46*disp(q)*sin(tau*f*t)]}),gold,3);
        d.dash(real(L+dL),61,real(L+dL),203,green);d.dim(X,218,774,218,'',wire);
        const r0=disp(L)*sin(tau*f*t);
        d.arrow(774,238,774+57*r0,238,gold,3.6,10);
        d.text('管口の変位',697,239,gold,16,'right');
        if(dL>0)d.text('補正 '+fmt(dL,3)+' cm',655,42,green,17,'right')
      }
      d.text('変位の節',clamp(X-45,76,490),237,cyan,17);
      const z=d.chart(89,289,728,119,0,span,0,1,'空気柱の長さ (cm)','共鳴の強さ',{ny:2});
      z.plot(amp,blue,2.7,0,span,720);z.mark(L,A);
      z.point(a,1,green);z.point(b,1,green);d.handle(X,y,(i,j)=>u.set({L:(774-i)/k}),28);
      d.zone(89,287,728,126,i=>u.set({L:(i-89)*span/728}))
    }}
 }
});

function lens(d,x,y,h,convex=true,col=blue){
 const points=seq(66,i=>{const q=(i%33)/16-1,z=i<33?q:-q;return [x+(i<33?1:-1)*(convex?4+13*(1-z*z):5+14*z*z),y+z*h]});
 d.poly(points,col+'44',col,2.4);d.line(x,y-h-12,x,y+h+12,col,1.3)
}
const objectD=r('a','物体とレンズの距離',5,70,1,30,'cm'),focal=r('f','焦点距離の大きさ',5,25,1,12,'cm');
const imageAt=(a,f)=>abs(a-f)<1e-7?null:f*a/(a-f);
function optics(d,u,{a,f,screen=0,covered=false,bundle=false,point=0,drag=true}){
 const b=imageAt(a,f),m=b==null?0:-b/a,W=349,mid=239,
   k=min(11,304/max(a,b<0&&b>-100?-b:0),466/max(35,screen,b>0&&b<130?b:0)),x0=W-k*a,xb=W+(b??0)*k;
 const height=min(80,146/max(1,abs(m))),H=125,focus=k*abs(f),end=screen?W+screen*k:bundle&&b>0?xb:854;
 d.line(27,mid,876,mid,steel);
 for(let side of [-1,1]){
   d.circle(W+side*focus,mid,4,wire);d.text('F',W+side*focus,mid+22,muted,16)
 }
 d.text('物体',x0,54,blue,19);d.arrow(x0,mid,x0,mid-height,blue,6,15);
 if(drag)d.handle(x0,mid-height,(i,j)=>u.set({a:(W-i)/k}),21);
 const emit=(frac,h,col)=>{
   const y0=-height*frac,slope=(h-y0)/(k*a)-h/(k*f);
   d.clip(17,78,862,312,()=>{
     beam(d,x0,mid+y0,W,mid+h,col,2.4);
     const Y=mid+h+(end-W)*slope;beam(d,W,mid+h,end,Y,col,2.4);
     if(d.trace&&b<0)d.dash(W,mid+h,xb,mid+m*y0,col,1.9);
     if(screen)d.circle(end,Y,3,col)
   })
 };
 if(bundle){
   const fs=point===0?[1,.57,.12]:[point===1?1:.12];
   if(d.trace){d.dash(x0,mid-height,x0,354,muted);d.dash(xb,min(mid,mid-height*m),xb,355,muted);
     d.dim(W+2,347,xb,347,'',green);d.text('像距離',clamp((W+xb)/2,426,810),369,green,16)}
   for(const frac of fs)for(let i=covered?0:-2;i<=1;i++)emit(frac,(i+.5)*56,frac===1?gold:frac>.5?green:pink)
 }else{
   emit(1,-height,gold);emit(1,0,hot);
   const h=-height*k*f/(k*(f-a));
   if(d.trace&&Number.isFinite(h)&&abs(h)<H)emit(1,h,green)
 }
 lens(d,W,mid,H,f>0);if(covered)d.rect(W-22,mid-H-10,44,H+10,dark,muted);
 d.text(f>0?'凸レンズ':'凹レンズ',W,54,cyan,19);
 if(b!=null&&xb>25&&xb<860&&(!screen||d.trace)){
   const mark=()=>d.arrow(xb,mid,xb,mid-height*m,covered?'#a98644':gold,5,12);
   if(b<0||screen)d.dashed(mark);else mark();
   d.text(b>0?'実像':'虚像',xb,393,gold,17)
 }
 if(screen){
   d.line(end,92,end,384,wire,4);d.handle(end,110,(x,y)=>u.set({screen:(x-W)/k}));
   d.text('スクリーン',clamp(end,442,803),52,ink,17);
   const blur=abs(1-screen/f+screen/a)*H;
   d.clip(10,92,874,292,()=>d.fade(clamp(1/(1+blur*.025),.18,1),()=>d.line(end,mid,end,mid+height*screen/a,gold,clamp(blur*1.1,8,42))));
   d.text(blur<3?'ピントが合う':b>0?'ぼけている':'映らない',703,417,blur<3?green:muted,18)
 }
 d.dim(x0,435,W,435,'',blue);d.text('a = '+fmt(a)+' cm',(x0+W)/2,463,blue,17);
 if(b&&xb>860||xb<25)d.text('像は表示範囲の外',670,90,muted,16);
 if(b===null)d.text('平行に進む光',685,89,green,18)
}
lab('W05','スクリーンにくっきり映る位置を探そう',[
 objectD,focal,r('screen','スクリーンまでの距離',1,150,.1,25,'cm'),
 action('ピントを合わせる',(s,u)=>{const b=imageAt(s.a,s.f);if(b>0&&b<=150)u.set({screen:b});else u.toast(b>150?'像が光学台の範囲を超えています。':'この配置ではスクリーンに実像を結べません。')})
],{
 trace:true,axes:['物体とレンズの距離','像距離'],hint:'物体とスクリーンの点線をドラッグ',
 presets:[['実像を探す',{a:30,f:12,screen:15}],['等倍で結像',{a:24,f:12,screen:24}],['焦点の内側',{a:8,f:12,screen:22}]],
 formula:'1/a + 1/b = 1/f　　鮮明な実像ができたとき f = ab/(a+b)',
 note:'近軸光線と薄いレンズを仮定します。破線の矢印は理論上の像です。スクリーンの光の幅はぼけを強調しています。虚像に対する光線の延長はスクリーン上の光ではありません。',
 quiz:['凸レンズの焦点より内側に物体を置くと？','スクリーンには結像しない','レンズの反対側に倒立像ができる','光は広がって進み、射出光を逆に延長した位置に虚像ができます。'],
 task:['物体とスクリーンの距離設定でピントが合うと仮定し、必要な焦点距離を求めよう。',2,'レンズからの2つの距離の積を和で割ります。現在の設定した焦点距離とは異なる場合があります。'],
 run(s){
   const {a,f,screen}=s,b=imageAt(a,f),blur=abs(1-screen/f+screen/a);
   return {v:[['像距離',b??'無限遠','cm'],['ぼけの指標',blur,'',3],['この台で必要な焦点距離',a*screen/(a+screen),'cm'],['結像',!(b>0)?'不可':blur<.024?'鮮明':'ぼけ','']],
    status:!(b>0)?'スクリーンをどこへ動かしても、実像はできません。':blur<.024?'ピントが合いました。物体距離と像距離から焦点距離を計算できます。':screen<b?'スクリーンをレンズから遠ざけてください。':'スクリーンをレンズに近づけてください。',
    draw(d,u){optics(d,u,s)}
   }
 }
});
lab('W06','密な場所は、変位の山と一致する？',[
 r('x','選んだ粒子の平衡位置',0,8,.1,3,'m'),r('L','波長',1.6,4,.2,3,'m'),r('A','変位の振幅',.04,.22,.01,.16,'m'),r('f','振動数',.5,2,.1,1,'Hz')
],{
 len:4,continuous:true,start:.45,pace:.3,trace:true,vec:true,hint:'粒子の列を押して選択',
 presets:[['最も密な所',{x:1.5,L:3},0],['変位の山',{x:.75,L:3},0],['動かして見る',{}]],
 formula:'ξ = A sin[2π(x/λ − ft)]　　局所の密度比 = 1/(1 + ∂ξ/∂x)',
 note:'横軸は粒子の平衡位置です。右への変位をグラフでは上向きに移します。振幅は変位の勾配の絶対値が1を超えない範囲です。',
 quiz:['変位が正から負へ急に下がる場所では？','粒子が密になる','粒子が疎になる','左にいる粒子が右へ、右にいる粒子が左へ近づきます。'],
 task:['この縦波が進む速さを求めよう。',2,'粒子の振動方向にかかわらず v = fλ です。'],
 run({x,L,A,f},t){
   const F=q=>A*sin(tau*(q/L-f*t)),p=F(x),z=1+tau*A/L*cos(tau*(x/L-f*t)),X=q=>87+89*q;
   return {v:[['右向き変位',p,'m',3],['密度比',1/z,'',3],['波の速さ',f*L,'m/s'],['平衡位置',x,'m']],
    status:abs(z-1)<.03?'この付近の密度は元の密度に近く、変位の大きさが最大に近い所です。':z<1?'負の傾きです。隣の粒子との距離が縮んでいます。':'正の傾きです。隣の粒子との距離が広がっています。',
    draw(d,u){
      d.text('粒子の運動',85,44,ink,20,'left');d.text('右へのずれを縦軸の正に取る',805,44,muted,18,'right');
      for(let i=0;i<=80;i++){
        const a=i/10,px=X(a+F(a));if(d.trace)d.circle(X(a),88,2.4,muted);
        for(let j=0;j<3;j++)d.circle(px,122+16*j,3.3,blue)
      }
      d.line(X(x),81,X(x),180,wire,2);d.ball(X(x+p),139,9,gold);
      d.vec(X(x),186,X(x+p),186,gold,3,7);d.zone(52,64,795,149,i=>u.set({x:(i-87)/89}));
      const b=d.chart(87,274,712,140,0,8,-.24,.24,'平衡位置 (m)','右向き変位 (m)',{ny:2,nx:8});
      b.plot(F,blue,3,0,8,280);b.mark(x,p,gold);d.dash(X(x),197,X(x),b.Y(p),gold);
      d.text('密',X(((t*f+.5)%1)*L),236,hot,17)
    }}
 }
});
function stringMode(s){
  const mu=[.001,.002,.004][s.kind],F=s.m*g,v=sqrt(F/mu),f0=v/(2*s.L),n=clamp(round(s.f/f0),1,10);
  return {mu,F,v,f0,n}
}
lab('W07','弦の共鳴から、未知の線密度を測ろう',[
 c('kind','弦の種類','弦A|弦B|弦C',1),r('L','弦の長さ',.5,1.5,.05,1,'m'),r('m','おもり',.2,1.2,.1,.5,'kg'),r('f','駆動振動数',10,160,.1,74,'Hz'),
 action('共振の山に合わせる',(s,u)=>{const {n,f0}=stringMode(s);u.set({f:clamp(n,max(1,Math.ceil(10/f0)),min(10,floor(160/f0)))*f0})})
],{
 len:s=>8/s.f,pace:s=>.6/s.f,start:.003,continuous:true,trace:true,axes:['駆動振動数','応答振幅'],
 presets:[['基本振動付近',{m:.5,kind:1,L:1,f:24.7}],['腹を3個に',{m:.5,kind:1,L:1,f:74.2}],['共振を外す',{f:65}]],
 formula:'λ = 2L/n　　v = f共鳴 λ　　μ = 張力 / v²',
 note:'両端固定の一様な弦で張力はおもりの重力とします。1〜10次の最も近いモードを代表させ、応答の幅は見やすく設定しています。共鳴付近で測定してください。高速な振動は低速表示です。',
 quiz:['長さと線密度が同じで張力を4倍にすると、基本振動数は？','2倍','4倍','波速は張力の平方根に比例します。'],
 task:['表示された腹の数で共振していると仮定し、線密度を求めよう。',3,'2L を腹の数で割って波長を求め、張力を (fλ)² で割ります。kg/m を g/m に換算します。'],
 run(s,t){
   const {n,F,f0}=stringMode(s),lambda=2*s.L/n,amp=q=>1/sqrt(1+((q/f0-clamp(round(q/f0),1,10))/.059)**2),A=amp(s.f);
   return {v:[['腹の数',n,'個'],['応答振幅',A,'',3],['波長',lambda,'m',3],['線密度の推定',1000*F/(s.f*lambda)**2,'g/m',3]],
    extra:[['張力',F,'N']],
    status:A>.96?'共振付近です。腹の数と弦長から波長を読み、線密度を求めましょう。':'まだ共振から離れています。山の近くで駆動振動数を細かく調整しましょう。',
    draw(d){
      d.line(93,59,93,218,wire,7);d.circle(776,165,27,dark,wire);d.line(803,165,803,225,wire);
      d.rect(768,226,70,43,gold);d.text(s.m+' kg',803,248,dark,15);
      const wave=f=>seq(361,i=>[93+683*i/360,138-72*A*f*sin(n*PI*i/360)]);
      if(d.trace)for(const k of [-1,1])d.dashed(()=>d.path(wave(k),steel));
      d.path(wave(sin(tau*s.f*t)),blue,4);
      for(let i=0;i<=n;i++)d.circle(93+683*i/n,138,5,hot);
      d.dim(93,239,776,239,'弦長 '+s.L+' m',wire);
      const z=d.chart(91,306,713,100,0,160,0,1,'振動数 (Hz)','応答振幅',{ny:2,nx:8});
      z.plot(amp,blue,2.5,0,160,600);z.mark(s.f,A)
    }}
 }
});
lab('W08','同じ高さの音でも、音色が変わるのは？',[
 r('f','基本振動数',110,550,5,220,'Hz'),r('b','第2倍音の振幅',0,1,.05,.6),r('d','第3倍音の振幅',0,1,.05,.35),r('e','第4倍音の振幅',0,1,.05,.1),action('合成した音を1.2秒聴く',tone)
],{
 len:s=>8/s.f,pace:s=>.45/s.f,timeUnit:'s',precision:5,trace:true,continuous:true,
 presets:[['基本音だけ',{b:0,d:0,e:0},0],['奇数次のみ',{b:0,d:.6,e:0},0],['倍音を重ねる',{b:.65,d:.4,e:.35},0]],
 formula:'y(t) = sin(2πft) + b sin(4πft) + d sin(6πft) + e sin(8πft)',
 note:'各成分は位相をそろえた正弦波です。波形の移動はスロー表示で、発音ボタンは実際の振動数の単音を小さな音で鳴らします。音の振幅は相対値です。',
 quiz:['基本音を残して第2倍音だけ強めると、合成波の基本周期は？','同じ','半分になる','すべての成分が基本音の1周期ごとに元の位相へ戻ります。'],
 task:['合成音の基本周期をミリ秒で求めよう。',0,'1/f 秒を1000倍して ms に直します。'],
 run(s,t){
   const amps=[1,s.b,s.d,s.e],f=(i,q)=>amps[i]*sin(tau*(q/1000+t)*s.f*(1+i)),period=1000/s.f;
   return {v:[['基本周期',period,'ms',3],['第2倍音',s.f*2,'Hz'],['第3倍音',s.f*3,'Hz'],['第4倍音',s.f*4,'Hz']],
    status:'下の合成波を比べましょう。倍音を変えても、黄色い2本の線の間が基本周期です。',
    draw(d){
      const colors=[wire,blue,green,pink];for(let j=0;j<4;j++){
        const y=48+j*55,col=colors[j];d.scaleText(j?j+1+'倍音':'基本音',28,y,col,17,'left');d.line(128,y,630,y,steel,1.2);
        d.path(seq(301,i=>[128+502*i/300,y-21*f(j,period*2*i/300)]),col,2.7);
        d.rect(683,y-7,159,14,grid);if(amps[j])d.rect(683,y-7,159*amps[j],14,col)
      }
      const z=d.chart(104,287,735,129,0,3*period,-3.6,3.6,'時間幅 (ms)','合成波',{nx:3,ny:2});
      z.plot(q=>amps.reduce((n,a,i)=>n+f(i,q),0),gold,3.5,0,3*period,460);
      if(d.trace)for(let i=1;i<=2;i++)d.dash(z.X(i*period),278,z.X(i*period),416,gold);
    }}
 }
});

lab('W09','どのピークを使えば音速を測れる？',[
 r('d','マイクの間隔',.3,4,.1,2,'m'),r('w','奥の壁までの距離',5,7,.1,5.5,'m'),sound,c('p','2本目で選ぶ信号','直接音|壁からの反射音')
],{
 len:43,start:15,pace:5,timeUnit:'ms',precision:2,trace:true,axes:['到達時間差','マイクの間隔'],hint:'マイク B をドラッグ',
 presets:[['直接音',{p:0}],['反射音を選ぶ',{p:1}],['測り直す',{},0,true]],
 formula:'音速 c = Δx/Δt　　反射音の経路長 = 2D − x',
 note:'音源からマイクAまでは0.50 m、奥の壁は音源から設定した距離です。単発パルスを使います。下に示す切り替え時刻と計算結果は、測定完了まで含めた理論値です。',
 quiz:['Aで直接音、Bで遅い反射音を読むと、求めた音速は？','小さく出る','大きく出る','距離を同じにして大きすぎる時間差で割るためです。'],
 task:['マイク間隔と選択した経路で求めた音速を計算しよう。',3,'Bの到達時刻からAを引き、ミリ秒を秒に直します。'],
 run({d:D,w,c,p},t){
   const T=x=>1000*x/c,A=T(.5),B=T(p?2*w-.5-D:.5+D),X=x=>102+101*x,loc=w-abs(w-c*t/1000);
   return {v:[['Aの時刻',A,'ms',3],['Bの選択時刻',B,'ms',3],['到達時間差',B-A,'ms',3],['測定した音速',1000*D/(B-A),'m/s']],
    status:p?'Bで遅い反射波を選んでいます。往復分が混ざるので、同じ間隔でも時間差が長くなります。':'同じ音の最初の到達を比べます。マイク間隔を変えて測定を記録しましょう。',
    draw(d,u){
      speaker(d,50,87);d.floor(99,141,733);d.line(X(w),34,X(w),141,wire,7);d.text('壁',X(w)+26,53);
      if(loc>=0){d.line(X(loc),40,X(loc),135,t<T(w)?blue:hot,5);d.arrow(X(loc),48,X(loc)+(t<T(w)?30:-30),48,ink)}
      for(let i=0;i<2;i++){
        const x=.5+i*D,col=i?gold:blue,Y=215+i*129;
        mic(d,X(x),95,col);d.text(i?'B':'A',X(x),37,col);
        const z=d.chart(101,Y,727,77,0,44,-1.1,1.1,i?'時刻 (ms)':'',i?'B':'A',{ny:2});
        const pulse=q=>exp(-q*q*4.2)*cos(q*10);
        const path=q=>pulse(q-T(x))+.52*pulse(q-T(2*w-x));
        if(d.trace)d.fade(.4,()=>z.plot(path,col,2,0,44,600));z.plot(path,col,2.5,0,t,610);z.mark(i?B:A,1,hot)
      }
      d.handle(X(.5+D),94,(i,j)=>u.set({d:(i-102)/101-.5}),23)
    }}
 }
});
lab('W10','管を何cm引くと、音が最も弱くなる？',[
 r('x','引き出し量',0,80,.1,17,'cm'),r('f','振動数',300,1200,10,500,'Hz'),sound,
 action('最初の最小位置',(s,u)=>u.set({x:25*s.c/s.f})),action('次の最小位置',(s,u)=>{const a=75*s.c/s.f;if(a>80)u.toast('次の最小位置は可動範囲の外です。振動数を上げてください。');else u.set({x:a})})
],{
 len:s=>6/s.f,start:.001,continuous:true,pace:s=>.55/s.f,precision:5,trace:true,hint:'右の管をドラッグ',
 presets:[['同じ長さ',{x:0},0],['弱め合う',{x:17,c:340,f:500},0],['再び強め合う',{x:34,c:340,f:500},0]],
 formula:'経路差 Δℓ = 2x　　I/I最大 = cos²(πΔℓ/λ)　　隣り合う最小位置の間隔 = λ/2',
 note:'2経路の元の長さと音の振幅は同じです。色の点は波面の位相を表し、空気の流れではありません。強度は両経路の合成の最大を1とします。',
 quiz:['管を5 cmだけ引き出すと経路差は？','10 cm',['5 cm','2.5 cm'],'上側と下側の2本がそれぞれ5 cm長くなります。'],
 task:['隣り合う弱め合いの位置の間隔を求めよう。',3,'波長 c/f の半分が引き出し量の間隔です。cmに直します。'],
 run({x,f,c},t){
   const L=c*100/f,I=q=>cos(tau*q/L)**2,X=565+3*x;
   return {v:[['経路差',2*x,'cm'],['相対強度',I(x),'',3],['波長',L,'cm'],['最小位置の間隔',L/2,'cm']],
    status:I(x)<.015?'出口で逆位相です。管の2か所が伸び、経路差が半波長の奇数倍になりました。':'引き出し量を変えると、2つの経路を通った音の位相差が変わります。',
    draw(d,u){
      d.line(385,40,385,84,wire,11);d.line(385,200,385,251,wire,11);
      d.text('音源',440,39,ink,18);d.text('出口',440,240,ink,18);
      for(const [z,col] of [[205,blue],[X,gold]]){
        const w=abs(z-385),len=2*w+116,sg=z>385?1:-1;
        const pts=[[385,84],[z,84],[z,200],[385,200]];
        d.path(pts,col,24);d.path(pts,dark,17);
        for(let q=3*L*((f*t)%1);q<len;q+=3*L){
          const v=q<w?[385+sg*q,84]:q<w+116?[z,84+q-w]:[z-sg*(q-w-116),200];
          d.circle(...v,6,col)
        }
      }
      if(d.trace)d.dash(565,53,565,227,muted);
      d.dim(565,51,X,51,'',gold);d.handle(X,143,i=>u.set({x:(i-565)/3}),39);
      d.bar(40,148,118,18,I(x),'出口の強さ',green);
      const z=d.chart(95,306,720,107,0,80,0,1,'引き出し量 (cm)','相対強度',{ny:2,nx:8});z.plot(I,green);z.mark(x,I(x),gold);
      d.zone(88,299,740,122,i=>u.set({x:(i-95)/9}))
    }}
 }
});
lab('W11','マイクを動かすと、どこで音が消える？',[
 r('d','音源間の距離',.5,3,.1,2,'m'),r('L','前方の距離',1,4,.1,2,'m'),r('x','マイクの位置',-3,3,.05,.75,'m'),r('f','振動数',250,1000,10,600,'Hz'),c('p','2つの音源','同位相|逆位相')
],{
 trace:true,axes:['マイクの位置','相対強度'],hint:'マイクか強度グラフをドラッグ',
 presets:[['中央・同位相',{x:0,p:0}],['中央・逆位相',{x:0,p:1}],['マイクを右へ',{x:1.2}]],
 formula:'Δr = r左 − r右　　Δφ = 2πΔr/λ + φ₀　　I/I最大 = cos²(Δφ/2)',
 note:'音速340 m/s。2つの音源は同じ振動数で、マイクでの振幅を等しいとしたモデルです。距離による減衰は無視します。青と橙の円弧は等位相面です。',
 quiz:['中央のマイクで、片方の音源の位相だけを反転すると？','強め合いと弱め合いが入れ替わる','強さは変わらない','経路差がゼロでも、初めから半周期ずれていれば打ち消し合います。'],
 task:['左の経路から右の経路を引いた値を求めよう。',2,'マイクは音源の中点を原点とした横座標にあります。2つの直角三角形で斜辺を求めます。'],
 run({d:D,L,x,f,p}){
   const a=q=>hypot(L,q+D/2),b=q=>hypot(L,q-D/2),lam=340/f,I=q=>cos(PI*((a(q)-b(q))/lam+p/2))**2,X=q=>450+112*q,y0=52,y=82+40*L;
   return {v:[['左の経路',a(x),'m',3],['右の経路',b(x),'m',3],['経路差',a(x)-b(x),'m',3],['相対強度',I(x),'',3]],
    status:'経路差は '+fmt((a(x)-b(x))/lam,2)+' 波長です。'+(p?'音源の初めの位相差がさらに半周期加わります。':'同位相なので経路差が波長の整数倍なら強め合います。'),
    draw(d,u){
      const fac=min(112,162/L),y2=y0+L*fac,x2=a=>450+fac*a;
      d.dash(x2(-3),y2,x2(3),y2);
      for(let i=0;i<2;i++){
        const x0=x2((i-.5)*D),col=i?hot:blue;
        if(d.trace)d.clip(35,y0,822,y2-y0+25,()=>d.fade(.36,()=>{for(let a=1-p*i*.5;a*lam<5;a++)d.arc(x0,y0,a*fac*lam,0,PI,col,1.8)}));
        d.line(x0,y0,x2(x),y2,col,3);d.rect(x0-18,23,36,28,col,wire);d.text(i?'B':'A',x0,37,dark,16)
      }
      mic(d,x2(x),y2);d.handle(x2(x),y2,i=>u.set({x:(i-450)/fac}));
      d.text(p?'逆位相':'同位相',82,46,ink,18);d.bar(720,59,126,17,I(x),'音の強さ',green);
      const z=d.chart(114,308,672,99,-3,3,0,1,'マイク位置 (m)','相対強度',{nx:6,ny:2});z.plot(I,green,3,-3,3,440);z.mark(x,I(x));
      d.zone(109,295,686,129,i=>u.set({x:(i-450)/112}))
    }}
 }
});
function person(d,x,y,h,eye,col=wire){
 const a=y-.75*h,b=y-eye;
 d.circle(x,b+1,h*.075,null,col,3);d.line(x,b+h*.077,x,y-h*.39,col,8);
 d.path([[x-14,y],[x,y-h*.39],[x+18,y]],col,7);d.path([[x-17,a+46],[x,a],[x+22,a+43]],col,5);
}
lab('W12','全身を見る鏡の長さは、離れると変わる？',[
 r('H','身長',140,190,1,168,'cm'),r('d','鏡との距離',50,280,5,155,'cm'),r('b','鏡の下端',0,130,.5,76,'cm'),r('w','鏡の長さ',25,145,.5,84,'cm'),
 action('全身が映る最小の鏡',(s,u)=>u.set({b:(s.H-12)/2,w:s.H/2}))
],{
 trace:true,hint:'鏡の中央を上下にドラッグ',
 presets:[['近づく',{d:70}],['遠ざかる',{d:270}],['短い鏡',{w:55}]],
 formula:'下端の高さ = h目/2　　上端の高さ = (H + h目)/2　　最短の長さ = H/2',
 note:'目は頭頂から12 cm下、足元と目と頭頂が同じ鉛直線上にあるモデルです。鏡は壁に沿って鉛直です。図では縦と横の縮尺を変えてあります。',
 quiz:['鏡からの距離を2倍にすると、全身が見える鏡の最短の長さは？','変わらない','2倍','反射点の高さは、目と虚像上の点の高さの平均です。'],
 task:['頭頂を見るために光が反射する高さを求めよう。',2,'頭頂の高さと目の高さの平均を取ります。'],
 run({H,d:D,b,w}){
   const e=H-12,lo=clamp(2*b-e,0,H),hi=clamp(2*(b+w)-e,0,H),Y=z=>435-z*1.91,X=450-D*1.26,U=900-X;
   return {v:[['見える身長の範囲',hi-lo,'cm'],['足元の反射点',e/2,'cm'],['頭頂の反射点',(H+e)/2,'cm'],['最短の鏡',H/2,'cm']],
    status:hi-lo>=H-.01?'頭頂と足元の両方が見えます。距離だけ変えて反射点の高さを比べましょう。':'鏡を通して見えるのは、床から '+fmt(lo)+'〜'+fmt(hi)+' cm の範囲です。',
    draw(d,u){
      d.floor(35,435,826);d.dash(450,12,450,436,steel);d.line(450,Y(b),450,max(5,Y(b+w)),cyan,9);
      person(d,X,435,H*1.91,e*1.91,wire);d.fade(.38,()=>person(d,U,435,H*1.91,e*1.91,blue));
      for(const [q,col] of [[0,gold],[H,green]]){
        const z=(q+e)/2,hit=z>=b&&z<=b+w;
        if(d.trace)d.dash(450,Y(z),U,Y(q),col,2);
        if(hit){beam(d,X,Y(q),450,Y(z),col);beam(d,450,Y(z),X,Y(e),col)}
        else d.dash(X,Y(e),450,Y(z),hot);
        d.circle(450,Y(z),6,hit?col:hot)
      }
      d.ball(X,Y(e),6,gold);if(hi>lo)d.line(U+32,Y(lo),U+32,Y(hi),green,5);
      d.handle(450,clamp(Y(b+w/2),36,417),(i,j)=>u.set({b:(435-j)/1.91-w/2}));
      d.text('物体',X,462,wire,18);d.text('虚像',U,462,blue,18);d.text('見える範囲',749,37,green,17)
    }}
 }
});
lab('W13','水中の物体は、斜めに見るとどの深さに見える？',[
 r('H','本当の深さ',10,90,1,50,'cm'),r('a','空気側の角度',0,72,1,45,'°'),r('n','液体の屈折率',1.1,1.7,.01,1.33)
],{
 trace:true,hint:'目の位置をドラッグ',
 presets:[['ほぼ真上',{a:3}],['斜め',{a:60}],['屈折率を上げる',{n:1.55}]],
 formula:'n sinθ水 = sinθ空気　　見かけの深さ h′ = h tanθ水/tanθ空気　　近軸では h′ ≈ h/n',
 note:'角度は水面の法線から測ります。屈折光を逆に延長し、物体を通る法線と交わる深さを見かけの深さと定義します。有限の開口での収差や両眼視は扱いません。',
 quiz:['空気から水面をほぼ垂直に見ると、物体は？','実際より浅く見える','実際より深く見える','光が水から空気へ出るとき法線から離れる向きに曲がります。'],
 task:['真上に近いとした近似で、見かけの深さを求めよう。',2,'実際の深さを液体の屈折率で割ります。'],
 run({H,a,n}){
   const A=a*rad,B=asin(sin(A)/n),h=a?H*tan(B)/tan(A):H/n,k=2.6,x=139,X=x+k*H*tan(B),Y=165,y=Y+k*H,j=Y+k*h;
   const eyeX=X+96*tan(A);
   return {v:[['水中の角度',B/rad,'°'],['見かけの深さ',h,'cm'],['近軸近似',H/n,'cm'],['近似との差',h-H/n,'cm']],
    status:'橙の光線を水中へ逆に延ばすと本当の物体より手前で交わります。斜めほど近軸近似との差が大きくなります。',
    draw(d,u){
      d.rect(25,Y,850,292,'#164462',null,0,0);d.line(25,Y,875,Y,cyan,3);
      d.dash(x,Y,x,y,muted);d.dash(X,Y-115,X,Y+192,muted);beam(d,x,y,X,Y,gold);beam(d,X,Y,eyeX,69,gold);
      d.dash(X,Y,x,j,hot,3);d.ball(x,y,12,gold);d.circle(x,j,11,null,hot,3);
      d.ellipse(eyeX,69,22,12,ink,wire);d.circle(eyeX,69,8,base);
      d.handle(eyeX,69,(i,j)=>u.set({a:solve(q=>x+k*H*tan(asin(sin(q*rad)/n))+96*tan(q*rad)-clamp(i,x,x+k*H*tan(asin(sin(72*rad)/n))+96*tan(72*rad)),0,72)}));
      if(d.trace){d.dim(67,Y,67,y,'',gold);d.line(96,Y+k*H/n,319,Y+k*H/n,blue,1.6)}
      d.text('実物',739,339,gold,19);d.text('逆に延長した位置',738,263,hot);d.text('近軸近似',739,400,blue);
      d.text('空気',67,120,ink,17);d.text('液体',739,201,cyan)
    }}
 }
});

lab('W14','レンズを交換すると、像はどこに移る？',[
 c('p','レンズ','凹レンズ|凸レンズ'),objectD,focal
],{
 trace:true,hint:'青い矢印の先をドラッグ',
 presets:[['凹レンズ',{p:0,a:30,f:12}],['同じ距離で凸',{p:1,a:30,f:12}],['凸の焦点の内側',{p:1,a:8,f:12}],['凸の焦点上',{p:1,a:12,f:12}]],
 formula:'1/a + 1/b = 1/f　　横倍率 m = −b/a　　凹レンズ f < 0',
 note:'近軸光線の作図です。光が実際に集まる側を b の正、物体側にできる虚像を負とします。実線は光線、破線は逆向きの延長です。',
 quiz:['実物体を凹レンズに近づけると、像の種類は？','正立の縮小虚像','倒立の実像','焦点距離が負で、像距離は常に負、倍率は0から1の間です。'],
 task:['符号を含めて像までの距離を求めよう。',0,'凹レンズは f を負に取り、b = af/(a−f) に代入します。'],
 run(s){
   const f=s.p?s.f:-s.f,b=imageAt(s.a,f);
   return {v:[['像距離',b??'無限遠','cm'],['横倍率',b==null?'—':-b/s.a,'倍',3],['焦点距離',f,'cm'],['像の種類',b===null?'無限遠':b<0?'正立虚像':'倒立実像','']],
    status:b===null?'物体は焦点上です。レンズを通った光線は平行になります。':b<0?'光は広がります。射出光を逆に延長すると、物体と同じ側に正立の虚像ができます。':'光がレンズの反対側で交わります。できる実像は倒立です。',
    draw(d,u){optics(d,u,{a:s.a,f})}
   }
 }
});
lab('W15','ピントを網膜に合わせるには、どの眼鏡？',[
 c('D','見る物体','遠方|1 m 先|25 cm 先'),r('ret','レンズから網膜まで',15,19,.1,17,'mm'),r('P','眼の基礎屈折力',53,64,.25,60,'D'),r('l','水晶体の調節分',0,6,.25,0,'D'),r('glass','眼鏡の屈折力',-5,5,.25,0,'D'),
 action('眼鏡で補正',(s,u)=>{const P=1000/s.ret-s.P-s.l+[0,1,4][s.D];u.set({glass:P});if(abs(P)>5)u.toast('眼鏡の調整範囲を超えます。水晶体の調節も変えてください。')})
],{
 trace:true,presets:[['近視の例',{D:0,P:60,ret:18,glass:0,l:0}],['遠視の例',{D:0,P:56,ret:17,glass:0,l:0}],['近くを見る',{D:2,P:59,ret:17,glass:0,l:4}]],
 formula:'1/b = P眼 + P調節 + P眼鏡 − 1/a　　1 D = 1 m⁻¹',
 note:'眼と眼鏡を同じ位置の薄いレンズとして近似した光学モデルです。図の眼鏡の位置は識別用に離しています。眼の屈折力には角膜の働きも含めています。',
 quiz:['遠くを見たとき網膜の手前に像ができる近視を補うレンズは？','凹レンズ','凸レンズ','凹レンズで全体の屈折力を弱め、像の位置を後ろへ移します。'],
 task:['水晶体の調節分をそのままにし、網膜に結像する眼鏡の屈折力を求めよう。',2,'網膜までの距離を m に直して逆数を取り、物体の距離と眼の屈折力を考慮します。'],
 run(s){
   const a=[0,1,4][s.D],P=s.P+s.glass+s.l-a,b=1000/P,delta=b-s.ret,cor=1000/s.ret-s.P-s.l+a,ok=abs(delta)<.06;
   return {v:[['像までの距離',b,'mm'],['網膜からのずれ',delta,'mm'],['必要な眼鏡',cor,'D'],['ピント',ok?'一致':delta<0?'網膜の手前':'網膜の奥','']],
    status:ok?'網膜付近で交わります。':delta<0?'網膜の手前で交わります。眼鏡の屈折力を小さくしてみましょう。':'網膜より奥で交わります。眼鏡か水晶体の屈折力を大きくしてみましょう。',
    draw(d){
      const X=287,Y=244,k=24,r=X+k*s.ret,j=X+k*b;
      d.ellipse((X+r)/2,Y,(r-X)/2+33,177,'#112d43',muted,3);d.dash(46,Y,863,Y,steel);
      d.line(r,118,r,368,green,6);lens(d,X,Y,128);if(s.glass)lens(d,145,Y,120,s.glass>0,gold);
      for(const h of [-91,-45,0,45,91]){
        const m=h*a/(k*1000);beam(d,29,Y+h-258*m,X,Y+h,blue);
        beam(d,X,Y+h,r,Y+h*(1-s.ret/b),gold);
        if(d.trace)d.dash(r,Y+h*(1-s.ret/b),min(875,j+40),Y+h*(1-(min(875,j+40)-X)/(k*b)),hot)
      }
      d.circle(j,Y,6,hot);d.text('眼鏡',133,65,gold);d.text('眼のレンズ',300,49,blue);d.text('網膜',r,80,green);
      d.text('像',j,274,hot);d.text(s.glass===0?'眼鏡なし':s.glass>0?'凸レンズ':'凹レンズ',141,423,gold);d.text('網膜上の光の広がり',526,448,muted,17);
      d.circle(681,447,clamp(abs(delta)*7,2,33),gold+'aa')
    }}
 }
});
lab('W16','明線を何本測ると、何区間分になる？',[
 r('l','光の波長',400,700,5,570,'nm'),r('d','スリット間隔',.1,.7,.01,.3,'mm'),r('L','スクリーンまで',.5,2.5,.1,1.5,'m'),r('a','左の明線の次数',-6,0,1,-2),r('b','右の明線の次数',1,6,1,3)
],{
 trace:true,hint:'測定位置を示す2本の点線をドラッグ',axes:['測った区間数','測定幅'],
 presets:[['1区間',{a:0,b:1}],['6区間',{a:-3,b:3}],['赤い光',{l:650}]],
 formula:'Δx ≈ Lλ/d　　λ ≈ d (x右 − x左)/[L(m右 − m左)]',
 note:'スリット幅は十分狭く、スクリーンの中央付近で近軸近似します。明線間隔の比較のため、縞の図は条件に応じて縮尺を調整します。色は波長の目安です。',
 quiz:['両端を含めて明線を6本数えたとき、端から端は何区間？','5区間',['6区間','7区間'],'両端の明線の間の隙間を数えます。'],
 task:['測定幅と区間数から光の波長を逆算しよう。',3,'測定幅を区間数で割ってから、スリット間隔を掛け、スクリーンまでの距離で割ります。単位をそろえます。'],
 run({l,d:D,L,a,b}){
   const dx=L*l/(1000*D),n=b-a,width=dx*n;
   return {v:[['明線の本数',n+1,'本'],['測った区間数',n,'区間'],['測定幅',n*dx,'mm',3],['波長の推定',1000*D*n*dx/(L*n),'nm']],
    status:'両端を含む '+(n+1)+' 本の明線には '+n+' 区間があります。1区間の幅は '+fmt(dx,3)+' mm です。',
    draw(d,u){
      const col=light(l),k0=clamp((16+10*dx)/dx,1,88),step=min(60,dx*k0),P=i=>450+i*step;
      const screen=d.ctx;d.rect(41,79,818,152,'#020913');
      for(let i=44;i<856;i++){screen.fillStyle=col;screen.globalAlpha=cos((i-450)*PI/step)**2;screen.fillRect(i,82,1.1,146)}screen.globalAlpha=1;
      d.text('明線の強度分布',56,38,ink,19,'left');d.text('中央が 0 次',831,38,muted,18,'right');
      if(d.trace)for(let j=-6;j<=6;j++){
        d.line(P(j),226,P(j),238,j>=a&&j<=b?gold:muted,2);
        d.scaleText(j,P(j),253,j>=a&&j<=b?gold:muted,15)
      }
      for(const [i,key] of [[a,'a'],[b,'b']]){
        d.dash(P(i),61,P(i),324,wire,2);d.handle(P(i),277,x=>u.set({[key]:round((x-450)/step)}),22)
      }
      d.dim(P(a),316,P(b),316,'',gold);d.text(fmt(n*dx,3)+' mm　（'+n+' 区間）',447,348,gold,21);
      const z=d.chart(97,381,702,52,-6*dx,6*dx,0,1,'位置 (mm)','',{nx:6,ny:1});
      z.plot(x=>cos(PI*x/dx)**2,col,2.7,-6*dx,6*dx,480)
    }}
 }
});
lab('W17','何次のスペクトルを測っている？',[
 c('j','光源の線','紫の線|緑の線|赤の線',1),r('N','格子の本数',100,500,10,300,'本/mm'),c('m','実際に測る次数','1次|2次'),c('read','計算に使う次数','1次|2次')
],{
 trace:true,axes:['測定次数','測定角'],
 presets:[['左右の1次',{m:0,read:0}],['2次を1次と読む',{m:1,read:0}],['正しく2次',{m:1,read:1}]],
 formula:'d sinθ = mλ　　格子間隔 d = 1/N mm　　θ = (θ右 − θ左)/2',
 note:'垂直入射、光源には3本の模擬スペクトル線（435 nm、546 nm、650 nm）を使います。角度は中央の0次からの偏角で、左右の両方を読みます。',
 quiz:['2次の線を1次の線として計算すると、波長は？','2倍に出る','半分に出る','同じ測定角に対し、割る次数を半分にしたためです。'],
 task:['選んだ計算用の次数で波長を求めよう。',3,'左右の角度差の半分の正弦を取り、格子間隔を掛けて次数で割ります。'],
 run({j,N,m,read}){
   const ls=[435,546,650],theta=(i,z)=>asin((z+1)*ls[i]*N/1e6),a=theta(j,m);
   return {v:[['左の角度',-a/rad,'°',3],['右の角度',a/rad,'°',3],['測定角',a/rad,'°',3],['逆算した波長',sin(a)*1e6/(N*(read+1)),'nm']],extra:[['測定次数',m+1,'次']],
    status:m===read?'中央の白い0次を基準に、同じ色の左右の角度を読みます。':'測った線と計算に使った次数が違います。計算値がどうずれるか確認しましょう。',
    draw(d){
      const X=450,Y=406,g=p=>[X+325*sin(p),Y-325*cos(p)],zoom=390/(48*rad);
      d.text('左右の回折角と明線',445,28);d.arc(X,Y,325,-PI*.79,-PI*.21,muted,2);
      for(let i=-50;i<=50;i+=2)d.line(...g(i*rad),X+(i%10?316:307)*sin(i*rad),Y-(i%10?316:307)*cos(i*rad),muted,1.5);
      for(let i=-40;i<=40;i+=10)d.scaleText(i+'°',X+352*sin(i*rad),Y-352*cos(i*rad),muted,15);
      d.line(X,Y,X,82,ink,3);
      for(let k=0;k<3;k++)for(let z=0;z<2;z++)for(const sign of [-1,1]){
        const T=sign*theta(k,z),hit=k===j&&m===z,col=light(ls[k]);
        if(d.trace||hit)d.fade(hit?1:.36,()=>d.line(X,Y,...g(T),col,hit?3.6:1.8));
        d.circle(...g(T),hit?6:3,col);if(hit)d.circle(...g(T),11,null,ink,2)
      }
      d.rect(356,399,188,14,steel);for(let i=0;i<23;i++)d.line(362+8*i,400,362+8*i,411,wire);
      d.arrow(X,475,X,414,ink);d.text('回折格子',298,410);d.scaleText('0次',404,443,ink,15);
      const estimate=sin(a)*1e6/(N*(read+1));
      d.bar(32,382,201,14,estimate/1300,'逆算した波長',light(ls[j]));
      d.scaleText('計算では '+(read+1)+'次',32,425,m===read?green:hot,18,'left');
      d.text(m===read?'次数が一致':'次数が不一致',785,375,m===read?green:hot,18);
      for(let i=0;i<2;i++){const x=i?790:110;d.scaleText((i?'右':'左')+' '+(m+1)+'次',x,261,muted);d.text(fmt((i?1:-1)*a/rad,2)+'°',x,308,light(ls[j]),24)}
    }}
 }
});
lab('W18','光が芯の中に閉じ込められる条件は？',[
 r('n','芯の屈折率',1.4,1.7,.01,1.5),r('m','外側の屈折率',1.1,1.69,.01,1.46),r('a','空気から入る角度',0,80,1,14,'°'),r('b','光線の面の回転',0,180,5,25,'°')
],{
 trace:true,pitch:.34,yaw:-.39,
 presets:[['全反射',{n:1.5,m:1.46,a:13}],['外に漏れる',{a:44,n:1.5,m:1.46}],['屈折率差を広げる',{n:1.6,m:1.35,a:40}]],
 formula:'sinθ芯 = sinθ入/n芯　　臨界角 θc = arcsin(n外/n芯)　　sinθ入の上限 = √(n芯² − n外²)',
 note:'空気から端面の中心へ入射する子午光線を作図します。側面への入射角は法線との角度です。全反射しないときは透過する光だけを追跡します。芯の円筒を短く太く表示しています。',
 quiz:['芯の屈折率を保って外側の屈折率を小さくすると、光を通せる入射角の範囲は？','広くなるか、すでに全域','必ず狭くなる','臨界角が小さくなり、全反射の条件を満たしやすくなります。'],
 task:['芯の中で軸と光線がなす角度を求めよう。',0,'空気の屈折率を1とし、入射角の正弦を芯の屈折率で割って逆正弦を取ります。'],
 run({n,m,a,b}){
   const th=asin(sin(a*rad)/n),lim=m<n?asin(m/n):null,hit=lim!==null&&PI/2-th>lim,A=asin(min(1,sqrt(max(0,n*n-m*m)))),R=.23;
   const P=(x,z)=>[x,z*cos(b*rad),z*sin(b*rad)],start=P(-2.55,0),path=[start];let x=-2.55,z=0,sign=1,escape=null;
   if(a===0)path.push(P(2.55,0));
   else while(x<2.55&&path.length<22){
     const next=x+abs(sign*R-z)/tan(th);
     if(next>=2.55){path.push(P(2.55,z+sign*(2.55-x)*tan(th)));break}
     x=next;z=sign*R;path.push(P(x,z));
     if(!hit){const q=asin(clamp(n*cos(th)/m));escape=P(x+sin(q)*1.25,z+sign*cos(q)*1.25);break}
     sign*=-1
   }
   return {v:[['芯の中の角度',th/rad,'°'],['側面への入射角',90-th/rad,'°'],['臨界角',lim==null?'なし':lim/rad,'°'],['入射角の上限',A/rad,'°']],
    status:escape?'臨界角を超えないので、光が側面から外へ伝わります。':path.length<=2?'この長さでは側面に届きません。入射角を大きくしてみましょう。':'側面で全反射します。進む向きの変化を、視点を回して確認しましょう。',
    draw(d){
      const v=d.framed(48,82,803,317,[-3.5,-2.55,2.55,3.75].flatMap(x=>d.view().ring([x,0,0],x===3.75?1.5:1,0)),124);
      for(let x of [-2.55,2.55]){v.path(v.ring([x,0,0],.58,0),steel,2);v.path(v.ring([x,0,0],R,0),blue,3)}
      for(let i=0;i<18;i++){
        const a=tau*i/18,p=(x,r)=>[x,r*cos(a),r*sin(a)];
        v.line(p(-2.55,.58),p(2.55,.58),'#7899bd55',1);v.line(p(-2.55,R),p(2.55,R),'#70cfff62',1.8)
      }
      v.arrow(P(-2.55-.91*cos(a*rad),-.91*sin(a*rad)),start,gold,4);
      v.path(path,gold,4);
      path.slice(1,-1).forEach(p=>d.circle(...v.p(p),5,wire));
      if(escape)v.arrow(path.at(-1),escape,hot,4);
      if(d.trace&&path.length>2)v.line(P(path[1][0],-.1),P(path[1][0],.99),wire);
      d.text('入射光',132,59,gold);d.text('芯の境界',437,59,blue);d.text('透過光',755,59,hot);
      d.text('空気からの入射角 '+a+'°',441,450,muted,19)
    }}
 }
});
lab('W19','レンズの上半分を覆うと、像は半分になる？',[
 c('p','レンズの開口','全体|上半分を覆う'),c('j','追跡する光','物体の3点|上の点|下の点'),r('a','物体までの距離',25,55,1,32,'cm'),r('f','焦点距離',8,18,1,15,'cm')
],{
 trace:true,hint:'物体の先端をドラッグ',
 presets:[['覆いなし',{p:0,j:0}],['半分覆う',{p:1,j:0}],['上端からの光だけ',{p:1,j:1}]],
 formula:'1/a + 1/b = 1/f　　像の高さの比 = |b/a|　　照度比 ≈ 開口面積の比',
 note:'理想的な薄いレンズで、開口の上下を等分します。各物点の像への寄与は開口面積に比例させます。回折や周辺減光は無視し、投影像の輝度は見やすく強調しています。',
 quiz:['レンズの上半分をふさいだときの像は？','全体が残って暗くなる','下半分だけが消える','物体のどの点からも、残った開口を通って像の対応する点へ光が届きます。'],
 task:['物体の大きさに対する像の大きさの比を求めよう。',1,'レンズの覆いは倍率に影響しません。像距離を物体距離で割ります。'],
 run({p,j,a,f}){
   const b=imageAt(a,f);
   return {v:[['像距離',b,'cm'],['大きさの比',abs(b/a),'倍'],['照度比',p?50:100,'%']],
    status:p?'残った半分を通る光が、どの物点からも届きます。像全体の明るさが下がります。':'各点からの光を別の色で示しました。開口を半分にして、同じ点に集まるか比べましょう。',
    draw(d,u){optics(d,u,{a,f,covered:!!p,bundle:true,point:j});d.text('像の明るさ',600,441,muted,17);d.rect(696,432,151,18,steel);d.rect(696,432,p?75:151,18,gold)}
   }
 }
});

lab('W20','音源が真横を通った瞬間、聞こえる音は？',[
 r('v','音源の速さ',10,80,5,45,'m/s'),r('b','道路からの距離',5,70,1,30,'m'),r('f','音源の振動数',200,800,10,500,'Hz'),sound
],{
 len:6,start:2.62,pace:.42,vec:true,trace:true,
 presets:[['接近中',{},1.8],['真横を通過',{},3],['真横で出た音が届く',{},s=>3+s.b/s.c],['全行程',{},0,true]],
 formula:'t受 = t発 + r(t発)/c　　f受 = f₀ / (1 + v動径/c)　　v動径 = dr/dt発',
 note:'観測者は道路から離れた位置に静止し、音源は右へ一定速度で運動します。各波面は放出位置を中心に広がります。隣り合う円は0.10秒間隔の代表波面で、実際の振動数は受信間隔から別に計算します。',
 quiz:['音源が真横に来た時刻に聞いているのは、いつ出た音？','少し前、まだ接近中の音','その瞬間に出た音','音が観測者まで到達する時間が必要です。'],
 task:['真横で出た音が観測者へ届くまでの時間を求めよう。',3,'最短距離を音速で割り、ミリ秒に直します。'],
 run({v,b,c,f},t){
   const x=q=>v*(q-3),r=q=>hypot(x(q),b),recv=q=>q+r(q)/c,emit=q=>solve(a=>recv(a)-q,q-2.4,q,28);
   const freq=q=>{const z=emit(q);return f/(1+v*x(z)/(r(z)*c))},e=emit(t);
   const k=min(2.5,365/(3*v)),X=q=>450+x(q)*k,y=77,Y=y+k*b;
   return {v:[['受け取った音の発射時刻',e,'s',3],['受信振動数',freq(t),'Hz',1],['受信周期',1000/freq(t),'ms',3],['真横からの伝播時間',1000*b/c,'ms',3]],
    status:e<3?'今聞こえるのは近づいていた時に出た音です。音源が真横に来た瞬間にも、まだ高く聞こえます。':'通過後に出た音が届き始め、受信間隔が長くなります。',
    draw(d){
      d.rect(26,57,847,42,grid);d.dash(28,y,869,y,muted);
      d.clip(24,14,852,274,()=>{
        if(d.trace)for(let i=floor(10*t);i>=floor(10*t)-16;i--){
          const q=i/10;d.circle(X(q),y,(t-q)*c*k,null,'#71c5ff72',1.7);d.circle(X(q),y,2.5,blue)
        }
        d.circle(X(e),y,r(e)*k,null,gold,3);d.line(X(e),y,450,Y,gold,2.6);
        d.ball(X(e),y,6,gold);d.ball(X(t),y,13,hot);d.vec(X(t),y-26,X(t)+v*.85,y-26,hot,4);
        d.circle(450,Y,9,green,wire)
      });
      d.tag('観測者',450,Y+26,green,17,108);d.tag('音源',X(t),37,hot,17,74);d.text('黄は今届く波面',60,266,gold,17,'left');
      d.rect(622,188,242,96,'#091b2af0');
      d.bar(640,220,203,8,f/1100,'発射',blue,fmt(f,1)+' Hz');
      d.bar(640,263,203,8,freq(t)/1100,'受信',green,fmt(freq(t),1)+' Hz');
      const z=d.chart(98,314,719,101,0,6,.72*f,1.36*f,'受信時刻 (s)','受信振動数 (Hz)',{nx:6,ny:2});
      d.dash(98,z.Y(f),817,z.Y(f),muted);d.dash(z.X(3),313,z.X(3),416,hot);
      z.plot(freq,green,3,0,6,200);z.mark(t,freq(t))
    }}
 }
});
lab('W21','エコーまでの時間を距離に直すには？',[
 r('D','壁の設定距離',10,150,2,68,'m'),sound,c('path','時間の使い方','往復を考える|片道と仮定')
],{
 len:s=>2*s.D/s.c+.08,start:.3,pace:.13,precision:4,trace:true,vec:true,hint:'右の壁をドラッグ',axes:['往復時間','壁までの距離'],
 presets:[['音を出す',{}],['反射の瞬間',{},s=>s.D/s.c],['エコー到着',{},s=>2*s.D/s.c]],
 formula:'往復経路 2D = cΔt　　壁までの距離 D = cΔt/2',
 note:'送信点と受信点は同じ位置です。壁での反射は瞬間的とし、直接音と反射音を単発パルスで表します。音速は一定です。',
 quiz:['0.4秒後にエコーが戻ったとき、片道にかかる時間は？','0.2秒','0.4秒','同じ道の往復を測っています。'],
 task:['壁までの正しい距離を求めよう。',3,'往復時間に音速を掛けた値の半分です。'],
 run({D,c,path},t){
   const T=2*D/c,X=104+D*4.77,distance=clamp(D-abs(D-c*t),0,D),x=104+distance*4.77;
   return {v:[['往復時間',T,'s',4],['音の経路長',2*D,'m'],['選んだ式の結果',c*T/(path?1:2),'m'],['壁までの距離',D,'m']],
    status:path?'片道として計算すると2倍の距離になります。光っている音の往復をもう一度追いましょう。':t<T/2?'音が壁へ向かっています。':t<T?'反射した音が戻ります。':'受信しました。音の進んだ距離の半分が、壁までの距離です。',
    draw(d,u){
      speaker(d,69,96);mic(d,103,198,green);d.rect(X,42,16,220,steel,wire);
      if(d.trace){d.dash(104,96,X,96,blue);d.dash(X,198,104,198,green)}
      d.handle(X+8,153,(i,j)=>u.set({D:(i-104)/4.77}));d.dim(104,30,X,30,'',wire);
      d.line(104,96,t<T/2?x:X,96,blue,4);
      if(t>=T/2)d.line(X,198,x,198,green,4);
      if(t<T){const y=t<T/2?96:198,col=t<T/2?blue:green;d.ball(x,y,10,col);d.vec(x,y-20,x+(t<T/2?35:-35),y-20,col)}
      d.text('往路',48,43,blue,16);d.text('復路',47,194,green,16);
      const measured=c*T/(path?1:2);
      d.text('計算に使う時間',217,251,muted,17,'left');
      d.rect(372,243,218,15,steel);d.rect(372,243,path?218:109,15,path?hot:green);
      d.line(481,237,481,265,wire,2);d.text(path?'往復全体':'半分だけ',665,251,path?hot:green,17);
      if(!d.hidden)d.text(fmt(measured,1)+' m',788,250,ink,17);
      const pulse=q=>exp(-q*q*9000)*cos(q*372),z=d.chart(100,311,713,103,-.04,1,-1.1,1.1,'時刻 (s)','マイクの信号',{ny:2});
      z.plot(q=>pulse(q)+.64*pulse(q-T),green,3,-.04,t,600);z.mark(t,pulse(t)+.64*pulse(t-T));d.dash(z.X(T),311,z.X(T),413,gold)
    }}
 }
});
lab('W22','望遠鏡をのぞくとき、2枚のレンズの間隔は？',[
 r('f','対物レンズの焦点距離',16,40,1,24,'cm'),r('g','接眼レンズの焦点距離',4,12,.5,8,'cm'),r('L','レンズの間隔',12,59,.5,29,'cm'),r('a','入射光線の傾き',-6,6,.5,3,'°'),
 action('平行光に調整',(s,u)=>u.set({L:s.f+s.g}))
],{
 trace:true,hint:'接眼レンズを左右にドラッグ',
 presets:[['間隔が短い',{f:24,g:8,L:28}],['ピントが合う',{f:24,g:8,L:32}],['長すぎる',{f:24,g:8,L:37}]],
 formula:'平行光の条件 L = f対物 + f接眼　　角倍率の大きさ = f対物/f接眼',
 note:'ケプラー式の望遠鏡を薄い凸レンズ2枚で作図します。光軸に近い光に対する近似です。中間像は対物レンズだけでつくる像を示し、角倍率は平行光に調整後の値です。',
 quiz:['ピントを合わせたまま接眼レンズの焦点距離を短くすると、角倍率は？','大きくなる','小さくなる','同じ大きさの中間像を、短い焦点距離の接眼レンズで見ます。'],
 task:['平行光に調整したときの角倍率の大きさを求めよう。',2,'対物レンズの焦点距離を接眼レンズの焦点距離で割ります。'],
 run({f,g,L,a}){
   const x=147,k=9.6,Y=235,j=x+k*L,b=tan(a*rad),im=x+k*f;
   return {v:[['間隔の適正値',f+g,'cm'],['焦点のずれ',L-f-g,'cm'],['角倍率の大きさ',f/g,'倍'],['調整',L===f+g?'平行光':'未調整','']],
    status:L===f+g?'対物レンズの中間像が接眼レンズの前焦点に一致し、平行光が出ます。':'青と橙の焦点マークを一致させ、接眼レンズから出る光の向きを比べてください。',
    draw(d,u){
      d.dash(25,Y,870,Y,muted);
      d.clip(24,72,852,310,()=>{
        for(let h of [-63,-30,0,30,63]){
          const m=b-h/(k*f),Q=h+m*(j-x);
          if(abs(Q)<117){beam(d,j,Y+Q,870,Y+Q+(870-j)*(m-Q/(k*g)),gold)}
          beam(d,29,Y+h-b*(x-29),x,Y+h,blue);beam(d,x,Y+h,j,Y+Q,green)
        }
      });
      lens(d,x,Y,125);lens(d,j,Y,117,true,gold);
      d.text('対物レンズ',x,48,blue);d.text('接眼レンズ',j,48,gold);d.handle(j,Y-105,i=>u.set({L:(i-x)/k}));
      d.circle(im,Y+k*f*b,7,green);
      if(d.trace){d.dash(im,Y+k*f*b,im,385,blue);d.dash(j-k*g,Y,j-k*g,380,gold);d.circle(im,382,6,blue);d.circle(j-k*g,367,6,gold)}
      d.dim(x,421,j,421,'',wire);d.text('レンズ間隔 '+fmt(L)+' cm',(x+j)/2,455,wire,18);
      d.text('中間像',739,413,green,18)
    }}
 }
});
lab('W23','直交する偏光板の間にもう1枚入れると？',[
 c('p','中央の偏光板','外す|入れる',1),r('a','中央の透過軸',0,90,1,45,'°'),r('i','入射光の強さ',20,100,5,100,'%')
],{
 vec:true,trace:true,hint:'中央の透過軸をドラッグ',disable:(s,k)=>k==='a'&&!s.p,
 presets:[['中央なし',{p:0}],['45°に入れる',{p:1,a:45}],['平行に戻す',{p:1,a:0}]],
 formula:'自然光 → I₁ = I₀/2　　I₂ = I₁ cos²θ　　I₃ = I₂ sin²θ',
 note:'入射光は自然光、3枚とも理想的な偏光板です。最初と最後の透過軸は直交しています。図の矢印は電場の振幅に比例し、下の棒は光の強さです。',
 quiz:['直交する2枚の間に1枚を入れた場合、最も明るくなる角度は？','45°',['0°','90°'],'投影を2回行うため、cos²θ sin²θ が最大の45°で最も明るくなります。'],
 task:['最後の偏光板を通った光の強さを、基準の光に対する百分率で求めよう。',2,'中央なしならゼロ、中央ありなら入射光に cos²θ sin²θ / 2 を掛けます。'],
 run({p,a,i},t){
   const A=a*rad,b=i/2,c=p?b*cos(A)**2:b,e=p?c*sin(A)**2:0;
   return {v:[['1枚目の後',b,'%'],['中央の後',c,'%'],['透過光',e,'%'],['入射光に対する割合',100*e/i,'%']],
    status:p?'中央の偏光板を通ると偏光の向きが変わります。最後の透過軸に沿う成分だけが残ります。':'最初と最後の透過軸が直交しているため、光は通りません。',
    draw(d,u){
      for(let j=0;j<3;j++){
        const x=161+j*286,y=193,q=[0,A,PI/2][j],I=[b,c,e][j],len=92*sqrt(I/50),col=[blue,gold,green][j];
        d.text([ '1枚目',p?'中央 '+a+'°':'中央なし','最後の1枚'][j],x,43,col);
        d.circle(x,y,102,dark,p||j!==1?col:steel,3);
        if(p||j!==1){
          d.local(x,y,q,()=>{
            if(d.trace)for(let k=-80;k<=80;k+=16){const h=sqrt(98*98-k*k);d.line(k,-h,k,h,grid,2)}
            d.line(0,-100,0,100,muted,2);d.vec(0,len,0,-len,col,5)
          });
          if(j===1)d.handle(x+95*sin(q),y-95*cos(q),(i,h)=>u.set({a:atan2(max(0,i-x),max(0,y-h))/rad}))
        }
        if(j<2)d.arrow(x+110,y,x+164,y,wire,2);d.bar(x-99,367,198,21,I/50,'強さ',col,fmt(I)+' %');
        d.rect(x-100,413,200,37,'rgb('+[1,.87,.47].map(v=>round(255*v*sqrt(I/50))).join(',')+')',steel,1)
      }
    }}
 }
});
function rainbow(n,b,k){
  // Meridional plane ray, embedded in the droplet by rotating around the incident axis.
  const i=asin(b),r=asin(b/n),p=[[-sqrt(1-b*b),b]];
  let theta=r-i;
  for(let j=0;j<=k;j++){
    const [x,y]=p.at(-1),u=cos(theta),v=sin(theta),l=-2*(x*u+y*v);
    const X=x+l*u,Y=y+l*v;p.push([X,Y]);
    if(j<k)theta=atan2(v-l*Y,u-l*X);
  }
  const [x,y]=p.at(-1),out=atan2(y,x)-i;
  return {p,out,B:acos(clamp(-cos(out),-1,1))}
}
lab('W24','主虹と副虹で、色の並びが逆になるのは？',[
 c('k','水滴の内部反射','1回・主虹|2回・副虹'),r('l','光の波長',410,680,5,640,'nm'),r('b','入射位置の高さ比',.05,.99,.01,.86),r('p','光線面の回転',0,180,5,12,'°'),
 action('光が集まる位置へ',(s,u)=>{const n=1.322+.0042/(s.l*.001)**2;u.set({b:sqrt(1-(n*n-1)/((s.k+2)**2-1))})})
],{
 trace:true,yaw:-.17,pitch:.18,
 presets:[['主虹・赤',{l:660,k:0,b:.86}],['主虹・青紫',{l:420,k:0,b:.85}],['副虹・赤',{l:660,k:1,b:.95}],['副虹・青紫',{l:420,k:1,b:.95}]],
 formula:'sin i = b/R　　sin r = sin i/n　　偏角 D = kπ + 2i − 2(k+1)r',
 note:'太陽光を水平に入射させ、水滴内外の光をスネルの法則と反射の法則で追跡します。屈折率は波長 λ を µm とした近似 n = 1.322 + 0.0042/λ²。観測角は反太陽方向から測ります。偏光と光量の損失は省きます。',
 quiz:['主虹で外側にある赤い光は、副虹ではどちら？','内側','外側','内部反射が1回増えると偏角の極値と観測角の対応が反転します。'],
 task:['水滴表面の法線から測る入射角を求めよう。',0,'入射位置の高さと半径の比の逆正弦を取ります。'],
 run({k,l,b,p}){
   const n=1.322+.0042/(l*.001)**2,z=rainbow(n,b,k+1),critical=x=>sqrt(1-(x*x-1)/((k+2)**2-1)),C=rainbow(n,critical(n),k+1).B/rad;
   return {v:[['入射角',asin(b)/rad,'°'],['水の屈折率',n,'',4],['今の観測角',z.B/rad,'°'],['集中する観測角',C,'°']],
    status:k?'副虹では2回反射します。赤が内側、青紫が外側に並びます。':'主虹では1回反射します。波長を変えて、光が集まる角度を比べましょう。',
    draw(d){
      const v=d.view(323,239,140),P=([x,y])=>[x,y*cos(p*rad),y*sin(p*rad)],col=light(l);
      d.circle(323,239,140,'#1b4662',blue,2);
      if(d.trace)for(let i=0;i<3;i++)v.path(v.ring([0,0,0],1,i),steel,1.3);
      const [x,y]=z.p.at(-1);
      v.arrow(P([-1.94,b]),P(z.p[0]),wire,3);v.path(z.p.map(P),col,4);
      v.arrow(P([x,y]),P([x+.88*cos(z.out),y+.88*sin(z.out)]),col,4);
      for(const q of z.p){d.circle(...v.p(P(q)),5,ink);if(d.trace)v.line(P(q),P([0,0]),'#bfdcf24d',1)}
      d.text('光が集まる方向',720,63);d.text('外側',728,124,muted,17);
      for(let j=0;j<=36;j++){
        const w=410+7.5*j,r=141+(k?36-j:j)*1.13;
        d.arc(725,357,r,-2.46,-.68,light(w),2)
      }
      d.text('内側',725,277,muted,17);d.text(k?'副虹':'主虹',725,318,ink);
      d.text('反太陽方向から',724,385,muted,17);d.text(fmt(C,2)+'°',725,425,col,26)
    }}
 }
});

lab('W25','鏡をどれだけ動かすと明暗が一周する？',[
 r('l','波長',400,700,5,600,'nm'),r('x','鏡を動かした距離',0,2100,1,450,'nm'),c('p','出発時の明暗','明るい|暗い'),
 action('鏡を1/4波長進める',(s,u)=>u.set({x:s.x+s.l/4})),action('1周期分進める',(s,u)=>u.set({x:s.x+s.l/2}))
],{
 trace:true,hint:'可動鏡を左右にドラッグ',axes:['鏡を動かした距離','明暗の周期数'],
 presets:[['出発点',{x:0}],['半周期',{l:600,x:150}],['3周期',{l:600,x:900}]],
 formula:'光路差の変化 Δ = 2x　　周期数 N = 2x/λ　　I/I最大 = cos²(2πx/λ + φ₀/2)',
 note:'2つの光路を往復した同じ強さの光を1点で比較します。鏡の移動と光線の間隔は強調表示です。「明暗の周期数」は出発点から一方向に動かしたときの値です。',
 quiz:['明暗が1周期変化したとき、鏡を動かした距離は？','半波長','1波長','鏡を動かした距離の2倍だけ往復光路が変わります。'],
 task:['明暗の変化から鏡の移動に対応する周期数を求めよう。',2,'鏡の移動距離を2倍にし、波長で割ります。'],
 run({l,x,p}){
   const X=342+136*x/2100,I=q=>cos(tau*q/l+p*PI/2)**2,col=light(l);
   return {v:[['光路差の変化',2*x,'nm'],['相対強度',I(x),'',3],['明暗の周期数',2*x/l,'周期',3],['1周期の鏡の移動',l/2,'nm']],
    status:'鏡の行きと帰りで、どちらの光路も '+x+' nm ずつ変化します。検出器と強度曲線を見比べましょう。',
    draw(d,u){
      d.rect(23,226,76,42,steel,wire);d.text('光源',61,247,ink,16);beam(d,99,247,232,247,col,4);
      d.line(199,280,265,214,cyan,8);d.line(182,73,283,73,wire,7);d.line(X,192,X,294,wire,8);
      beam(d,232,247,X,247,gold);beam(d,X,254,226,254,gold);beam(d,232,247,232,73,blue);beam(d,226,73,226,381,blue);
      beam(d,226,254,219,381,gold);d.handle(X,211,(i,j)=>u.set({x:(i-342)*2100/136}));
      d.text('固定鏡',232,39);d.text('可動鏡',X,163);if(d.trace){d.dash(342,190,342,328,muted);d.dim(342,318,X,318,'',wire)}
      d.circle(222,402,39,dark,muted);d.fade(I(x),()=>d.circle(222,402,32,col));
      d.text('検出器',116,400,ink,18);
      const z=d.chart(558,111,294,245,0,2100,0,1,'鏡の移動 (nm)','検出器の相対強度',{ny:2,nx:3});
      z.plot(I,col,3,0,2100,460);z.mark(x,I(x));d.text('1周期 '+fmt(l/2)+' nm',713,435,muted,17)
    }}
 }
});
lab('W26','輪の半径をどう整理すると直線になる？',[
 r('l','光の波長',400,700,5,550,'nm'),r('R','曲率半径',.4,3,.1,1.5,'m'),r('n','暗い輪の次数',1,12,1,5,'次'),
 action('内側の暗線',(s,u)=>u.set({n:s.n-1})),action('外側の暗線',(s,u)=>u.set({n:s.n+1}))
],{
 trace:true,axes:['暗い輪の次数','半径の2乗'],hint:'暗い輪を押して測定',
 presets:[['1次',{n:1}],['4次',{n:4}],['9次',{n:9}]],
 formula:'反射の暗線 rₘ² = mλR　　傾き = λR',
 note:'平面ガラスと平凸レンズの間を空気とし、ほぼ垂直に入射した反射光を見ます。反射の一方で位相がπずれるため、中心は暗くなります。膜厚は r²/(2R) に近似します。全体が収まるよう倍率を調整します。',
 quiz:['暗い輪の次数を1から4にすると半径は何倍？','2倍',['4倍','16倍'],'半径の2乗が次数に比例します。'],
 task:['選んだ暗線の半径と次数から曲率半径を求めよう。',3,'R = r²/(mλ) です。半径と波長をどちらも m に直します。'],
 run({l,R,n}){
   const S=.001*l*R,r=sqrt(n*S),k=clamp(55/(.8+.25*S),32,195/sqrt(12*S)),col=light(l);
   return {v:[['暗線半径',r,'mm',4],['半径の2乗',r*r,'mm²',4],['2乗のグラフの傾き',S,'mm²/次',4],['曲率半径の推定',r*r/(n*l*.001),'m',3]],
    status:'中心を0次とします。複数の輪を選んで記録すると、半径の2乗と次数のグラフが直線になります。',
    draw(d,u){
      d.circle(237,239,210,'#02080c',steel);
      for(let i=1;i<=205;i++)d.fade(sin(PI*(i/k)**2/S)**2,()=>d.circle(237,239,i,null,col,1.4));
      d.line(58,77,58+k,77,wire,3);d.scaleText('1 mm',58+k/2,54,wire,16);d.circle(237,239,r*k,null,wire,2.2);d.arrow(237,239,237+r*k,239,wire,3);d.circle(237,239,3,ink);
      d.zone(32,36,411,406,(x,y)=>u.set({n:round((hypot(x-237,y-239)/k)**2/S)}));d.text('暗線半径 '+fmt(r,3)+' mm',229,466,gold,17);
      const z=d.chart(544,104,286,263,0,12,0,12*S,'次数','半径の2乗 (mm²)',{nx:4});
      if(d.trace)z.plot(q=>q*S,blue);for(let i=0;i<=12;i++)z.point(i,i*S,muted,4.5);z.mark(n,n*S,gold);
      d.text('r² が次数に比例',681,448,blue,18)
    }}
 }
});
function modeOn(s){
 const ij=[[1,1],[2,1],[1,2],[2,2],[3,2]][s.m],F=25/2*hypot(ij[0]/1.2,ij[1]/.9);
 return {F,ij,shape:(x,z)=>sin(PI*ij[0]*x)*sin(PI*ij[1]*z)}
}
lab('W27','膜のどこを押すと、よく振動する？',[
 c('m','調べる振動モード','1 × 1|2 × 1|1 × 2|2 × 2|3 × 2',1),r('x','駆動位置・横',0,1,.025,.25),r('z','駆動位置・奥行き',0,1,.025,.5),r('f','駆動振動数',12,50,.1,25),
 action('固有振動数に合わせる',(s,u)=>u.set({f:modeOn(s).F}))
],{
 len:s=>8/s.f,pace:s=>.54/s.f,continuous:true,start:.01,precision:4,trace:true,pitch:.62,yaw:-.48,
 presets:[['節を押す',{m:1,x:.5,z:.5,f:25},.01],['腹を押す',{m:1,x:.25,z:.5,f:25},.01],['四つの腹',{m:3,x:.25,z:.25,f:34.7},.007]],
 formula:'fₘₙ = (v/2)√[(m/a)² + (n/b)²]　　振動形は sin(mπx/a) sin(nπz/b)',
 note:'四辺を固定した1.2 m × 0.9 mの膜で波速25 m/sです。選択した1モードの定常応答を、減衰比0.035の強制振動として表示します。位置は各辺に対する割合で、変位は拡大表示です。ほかのモードは含めません。',
 quiz:['ある固有振動の節線上を点で駆動すると、そのモードの応答は？','励起されない','最大になる','その位置ではモードの変位がゼロで、力がそのモードへ仕事をしません。'],
 task:['選択したモードの固有振動数を求めよう。辺1.2 mと0.9 m、波速25 m/s。',0,'各方向の次数を対応する辺の長さで割り、2乗和の平方根に波速の半分を掛けます。'],
 run(s,t){
   const {F,ij:[a,b],shape}=modeOn(s),q=s.f/F,r=.07*q,z=1-q*q,amp=.07*shape(s.x,s.z)/hypot(r,z),phase=atan2(r,z),v0=amp*cos(tau*s.f*t-phase);
   return {v:[['固有振動数',F,'Hz'],['駆動位置の寄与',abs(shape(s.x,s.z)),'',3],['相対応答',abs(amp),'',3],['内部の節線',a+b-2,'本']],
    status:abs(amp)<1e-6?'駆動点が節線に重なり、このモードは振動しません。':abs(q-1)<.03?'共振付近です。節の両側で膜が逆向きに動きます。':'固有振動数に近づけると応答が大きくなります。黄色い点が駆動位置です。',
    draw(d){
      const v=d.view(431,233,200),P=(x,y)=>[2.4*(x-.5),.42*v0*shape(x,y),1.8*(y-.5)];
      for(let j=0;j<22;j++)for(let i=0;i<30;i++){
        const z=v.W[2]>=0?j:21-j,x=v.W[0]>=0?i:29-i;
        const part=[[0,0],[1,0],[1,1],[0,1]].map(([dx,dy])=>P((x+dx)/30,(z+dy)/22)),Y=part[0][1];
        const col='hsl('+(Y<0?199:174)+' 58% '+(36+abs(Y)*55)+'%)';v.poly(part,col,'#173d53',.75)
      }
      for(let i=0;i<=a;i++)v.line(P(i/a,0),P(i/a,1),i>0&&i<a?wire:steel,3.4);
      for(let i=0;i<=b;i++)v.line(P(0,i/b),P(1,i/b),i>0&&i<b?wire:steel,3.4);
      const p=P(s.x,s.z);d.ball(...v.p(p),9,gold);if(d.trace)v.arrow(V.add(p,[0,.51,0]),p,gold,3);
      d.text('白線は節',127,57,ink,19);d.text('駆動点',773,57,gold);d.text('モード '+a+' × '+b,747,438,muted,18)
    }}
 }
});
lab('W28','波源が波を追い越すと、波面の外側は？',[
 r('M','マッハ数',.5,3,.05,1.6),sound,r('gap','代表波面の放出間隔',.1,.5,.05,.2,'s')
],{
 len:2.5,start:2.2,pace:.32,trace:true,vec:true,yaw:-.47,pitch:.32,
 presets:[['音速未満',{M:.75},2.1],['音速と同じ',{M:1},2.1],['音速の2倍',{M:2},2.1]],
 formula:'M = v/c　　M > 1 のとき sinμ = c/v = 1/M',
 note:'一定速度の点波源が等間隔に出した球面波を描きます。円錐は無限に運動した場合の包絡面の一部です。放出開始以前の波は描きません。衝撃波の強度や非線形性は扱いません。',
 quiz:['超音速のまま速さを上げると半頂角は？','小さくなる','大きくなる','sinμ = 1/M だからです。'],
 task:['波源の速さを求めよう。',0,'波の速さとマッハ数を掛けます。'],
 run({M,c,gap},t){
   const A=M>1?asin(1/M):null,v=M*c;
   return {v:[['波源の速さ',v,'m/s'],['半頂角',A?A/rad:'円錐なし','°'],['最初の波面の半径',c*t,'m']],
    status:M>1?'球面波に接する金色の面がマッハ円錐です。正面と斜めから角度を比べましょう。':M===1?'進行方向側で球面波が波源の位置に重なります。':'波源はすべての過去の波面の内側にあります。',
    draw(d){
      const v0=d.view(),x=(M-1)*t/2,front=2.5*(M+1)/2,back=-1.25*(M-1);
      const V=d.framed(60,36,780,378,[[front+.64,0,0],...seq(3,i=>v0.ring([back,0,0],2.5,i,48))].flatMap(p=>Array.isArray(p[0])?p:[p]),88),O=[M*t-x,0,0];
      // World coordinates are expressed in sound-seconds. Convert the reference length to metres.
      const metre=500*V.k/c;d.line(72,439,72+metre,439,ink,3);for(const j of [72,72+metre])d.line(j,431,j,447,ink,2);
      d.scaleText('500 m',72+metre/2,463,muted,16);
      d.text('同じ時刻に進んだ距離',371,419,muted,16,'left');
      d.rect(371,440,203,9,steel);d.rect(371,440,203*c*t/900,9,blue);d.text('波面',609,444,blue,16);
      for(let i=0;i<=t/gap;i++){
        const q=i*gap,ctr=[M*q-x,0,0],r=t-q;
        d.fade(.45,()=>{for(let j=0;j<3;j++)V.path(V.ring(ctr,r,j,56),blue,1.6)});
        if(d.trace)d.circle(...V.p(ctr),3,muted)
      }
      if(A&&d.trace){
        const end=[t/M-x,0,0],ring=V.ring(end,t*cos(A),0,40);
        V.path(ring,gold,2.5);for(let i=1;i<ring.length;i++){
          V.poly([O,ring[i-1],ring[i]],gold+'0e',null,0);if(i%4===0)V.line(O,ring[i],gold,1.8)
        }
      }
      d.ball(...V.p(O),10,hot);if(d.vectors)V.arrow(O,Lab.V.add(O,[.63,0,0]),hot,4);
      d.tag('球面波',104,43,blue,18,95);d.tag(A?'マッハ円錐':'波源',783,43,A?gold:hot,18,139);d.text('M = '+fmt(M),746,446,ink)
    }}
 }
});

})();
