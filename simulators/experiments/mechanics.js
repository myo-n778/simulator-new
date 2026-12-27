/* 力学　運動・力・エネルギー・振動・回転 */
(() => {
'use strict';
const {lab,r,c,action,seq,fmt,solve,random,clamp,mix,V,ink,muted,grid,base,blue,hot,gold,green,pink,lilac,cyan,wire,dark,steel,
  sin,cos,tan,asin,acos,atan2,sqrt,hypot,abs,min,max,exp,log,floor,round,pow,PI,tau,rad,g}=Lab;

const mass=(k,n,v=2,l=.5,h=5,step=.5)=>r(k,n,l,h,step,v,'kg');
const grav=r('g','重力加速度',1.6,11,.1,9.8,'m/s²');
const startAt=(v,t,a)=>v*t+a*t*t/2;
function block(d,x,y,w,h,col=blue,label=''){
  d.rect(x,y,w,h,d.grad(x,y,x,y+h,[col,'#1e4965']),col,2,5);
  d.line(x+5,y+6,x+w-5,y+6,'#ffffff66',2);
  if(label)d.text(label,x+w/2,y+h*.54,ink,18,'center',w-4)
}
function wheel(d,x,y,r=24,angle=0,col=wire){
  d.circle(x,y,r,dark,col,3);
  for(let a=0;a<tau-.01;a+=PI/3)d.line(x,y,x+(r-2)*cos(a+angle),y+(r-2)*sin(a+angle),steel,3);
  d.circle(x,y,4,col)
}
lab('M01','引き返す瞬間、打点の間隔と速度はどうなる？',[
  r('v','初速度',.5,3,.1,2,'m/s'),r('a','加速度',-2,1,.1,-1,'m/s²'),c('hz','打点の頻度','10 Hz|50 Hz|60 Hz')
],{
  len:4,start:2.8,pace:.65,vec:true,trace:true,axes:['時刻','位置'],
  presets:[['等速で進む',{v:1,a:0}],['途中で戻る',{v:2,a:-1}],['折り返しで止める',{v:2,a:-1},2]],
  formula:'x = v₀t + at²/2　　v = v₀ + at　　速さ = |v|',
  note:'出発位置を原点、右向きを正とします。同じ場所を通る打点は、往路と復路の上下2列にずらして表示します。グラフの縦軸は条件に合わせて調整します。',
  quiz:['一定の負の加速度で右から左へ向きを変える瞬間、ゼロになるのは？','速度','加速度','速度は正から負へ移ります。加速度はその瞬間も負です。'],
  task:['台車の位置を求めよう。',0,'初速度による変位と加速度による変位を符号付きで足します。'],
  run({v,a,hz},t){
    const f=[10,50,60][hz],pos=z=>startAt(v,z,a),vel=z=>v+a*z,x=pos(t),speed=vel(t);
    const turn=a<0?clamp(-v/a,0,4):4,lo=min(-1,pos(4)),hi=max(2,pos(4),pos(turn)),X=u=>80+725*(u-lo)/(hi-lo);
    return {v:[['位置',x,'m'],['速度',speed,'m/s'],['速さ',abs(speed),'m/s'],['グラフの加速度',a,'m/s²']],
      status:speed<-.0001?'台車は左に戻っています。速度は負でも、速さは正です。':abs(speed)<1e-6?'折り返し点です。速度はゼロ、加速度は左向きです。':'台車は右向きです。打点の間隔を、同じ時間幅で比べましょう。',
      draw(d){
        d.floor(38,114,822);d.cart(X(x),114,76,blue);d.dash(X(0),62,X(0),186,muted);
        d.text('原点',X(0),203,muted,16);
        d.vec(X(x),40,X(x)+speed*min(55,175/max(abs(vel(4)),v)),40,gold,4);
        d.rect(35,135,828,48,'#d9e9f2',steel);
        for(let i=0;i<=floor(t*f+1e-7);i++){
          const q=i/f;d.circle(X(pos(q)),q<=turn?149:169,(i%5===0?4:2.5),q<=turn?'#0e579b':'#bc4534')
        }
        d.text('往',52,149,'#0e579b',15);d.text('復',52,169,'#ab3c27',15);
        d.text('右を正とする',841,205,muted,16,'right');
        const graphs=[[pos,lo,hi,'位置 x  (m)',blue],[vel,min(-1,vel(4)),max(1,v,vel(4)),'速度 v  (m/s)',gold],[()=>a,-2.2,1.6,'加速度 a  (m/s²)',green]];
        graphs.forEach(([fn,y0,y1,name,col],i)=>{
          const z=d.chart(54+i*294,267,225,155,0,4,y0,y1,'時刻 (s)',name,{ny:2,col});
          if(d.trace)d.fade(.44,()=>z.plot(fn,col,2));
          z.plot(fn,col,3.6,0,t);z.mark(t,fn(t),col)
        })
      }}
  }
});

lab('M02','速く打ち出した球ほど、長く空中にいる？',[
  r('h','高さ',1,6,.1,3,'m'),r('v','横向きの初速度',0,10,.5,6,'m/s'),grav
],{
  len:s=>sqrt(2*s.h/s.g),pace:.22,start:.47,precision:3,vec:true,trace:true,restart:false,
  presets:[['ゆっくり投射',{v:2}],['速く投射',{v:8}],['月の重力',{g:1.6,v:3}]],
  formula:'x = v₀t　　y = h − gt²/2　　着地時刻 t = √(2h/g)',
  note:'空気抵抗を無視し、同じ高さ・異なる横位置から同時に放します。水平方向の距離は右の球の出発位置を原点に測ります。',
  quiz:['横向きの初速度だけを2倍にすると着地時刻は？','変わらない',['2倍','半分'],'どちらの球も、初速度の鉛直成分がゼロです。'],
  task:['投射から着地までの時間を求めよう。',2,'落下距離を gt²/2 とおいて、正の時刻を求めます。'],
  run({h,v,g},t){
    const T=sqrt(2*h/g),y=max(0,h-g*t*t/2),k=min(330/6,590/max(10,v*T)),Y=z=>420-(h-g*z*z/2)*55,X=z=>230+v*z*k;
    return {v:[['両球の高さ',y,'m'],['水平移動',v*t,'m'],['着地時刻',T,'s',3],['落下速度の大きさ',g*t,'m/s']],
      status:t>=T?'同時に着地しました。横向きの初速度を変えて、もう一度放してみましょう。':'同じ時刻の2球を結ぶ線は水平です。鉛直方向の動きは一致しています。',
      draw(d){
        d.floor(60,434,806);d.ruler(76,420,76,90,6,.2,'m',0,muted,5);
        d.text('自由落下',130,35,blue,20);d.text('水平投射',296,35,gold,20);d.text('点は等しい時間間隔',840,35,muted,17,'right');
        d.dash(93,Y(0),856,Y(0));d.dash(137,Y(0),137,423,blue);
        if(d.trace)for(let i=0;i<=10;i++){
          const z=i*T/10;if(z>t+.00001)break;d.fade(.53,()=>{d.line(137,Y(z),X(z),Y(z),steel,1.4);d.circle(137,Y(z),4,blue);d.circle(X(z),Y(z),4,gold)})
        }
        d.line(137,Y(t),X(t),Y(t),green,2);d.ball(137,Y(t),14,blue);d.ball(X(t),Y(t),14,gold);
        for(const x of [137,X(t)])d.vec(x,Y(t),x,Y(t)+g*t*6,green);
        d.vec(X(t),Y(t),X(t)+v*6,Y(t),gold);
        d.dim(230,460,X(t),460,'',gold);d.text('x',X(t)+20,460,gold);
        d.tag('同じ高さ',clamp((137+X(t))/2,250,760),Y(t)-32,green,17)
      }}
  }
});
lab('M03','上に動いているとき、体重計は必ず重く示す？',[
 mass('m','質量',50,20,90,1),r('a','加速・減速の大きさ',.5,3,.1,1.5,'m/s²'),c('kind','運転','上昇|下降|自由落下')
],{
  len:s=>s.kind===2?1.6:6,start:4.85,vec:true,trace:true,pace:.78,
  presets:[['上昇・加速',{kind:0},1],['上昇・等速',{kind:0},3],['上昇・減速',{kind:0},5],['自由落下',{kind:2}]],
  formula:'N − mg = ma　　体重計が受ける力 N = m(g + a)',
  note:'上向きを正とし、地上の重力加速度は9.8 m/s²です。かごと人は同じ加速度で運動します。加速度の切り替えは瞬間的とし、自由落下は落下中のみを扱います。',
  quiz:['上昇しながら止まろうとするとき、体重計の示す力は？','重力より小さい',['重力と同じ','重力より大きい'],'加速度は下向きなので、床から受ける垂直抗力が減ります。'],
  task:['人が体重計を押す力の大きさを求めよう。',2,'運動方向ではなく加速度の符号に注意し、m(g + a) を計算します。'],
  run({m,a,kind},t){
    const fall=kind===2,k=kind===0?1:-1,A=q=>fall?-g:q>=6?0:k*a*(q<2?1:q<4?0:-1);
    const speed=fall?-g*t:k*a*min(t,2,6-t),pos=fall?-g*t*t/2:k*a*(t<=2?t*t/2:t<=4?2*t-2:8-(6-t)**2/2);
    const N=q=>m*(g+A(q)),baseY=fall?196:kind===0?409:203,Y=baseY-pos*(fall?14:24/a);
    return {v:[['速度',speed,'m/s'],['加速度',A(t),'m/s²'],['体重計の力',N(t),'N'],['質量換算',N(t)/g,'kg']],
      status:fall?'人も床も同じ加速度で落下します。重力は働いていても、体重計はゼロです。':(t>=6?'停止時':kind?'下降中':'上昇中')+'の加速度は'+(A(t) >0?'上向きです。重力より大きい力で床が押し返します。':A(t)<0?'下向きです。体重計の値は静止時より小さくなります。':'ゼロです。静止しているときと同じ値です。'),
      draw(d){
        for(let i=0;i<2;i++)d.line(89+275*i,28,89+275*i,448,steel,5);
        for(let i=0;i<6;i++)d.line(37,425-i*74,75,425-i*74,muted,2);
        d.line(227,0,227,Y-164,wire,4);d.rect(98,Y-164,257,174,'#1a3648',wire,3);
        d.rect(153,Y-16,147,17,green);d.circle(218,Y-127,16,wire);
        d.path([[185,Y-66],[193,Y-98],[218,Y-106],[243,Y-98],[251,Y-66]],wire,8);
        d.line(218,Y-104,218,Y-61,blue,30);d.path([[202,Y-22],[211,Y-58],[226,Y-58],[236,Y-22]],wire,11);
        d.vec(166,Y-78,166,Y-78+g*5,hot,4);d.vec(276,Y-24,276,Y-24-(g+A(t))*7,green,4);
        d.text('mg',140,Y-62,hot);d.text('N',307,Y-70,green);
        d.vec(404,Y-82,404,Y-82-speed*9,gold,4);d.text('v',430,Y-82,gold);
        d.gauge(665,152,120,N(t)/(m*g*1.5),'体重計','N',gold,0,m*g*1.5);
        const z=d.chart(510,265,340,148,0,fall?1.6:6,0,m*g*1.5,'時刻 (s)','体重計 (N)',{ny:3,nx:fall?4:3});
        z.plot(N,green,4,0,t);z.mark(t,N(t));if(d.trace)d.dash(510,z.Y(m*g),850,z.Y(m*g),hot);
        d.text('重力',848,237,hot,17,'right')
      }}
  }
});
lab('M04','水中でさらに深くすると、浮力は大きくなる？',[
  r('h','底面の深さ',0,50,1,32,'cm'),r('rho','液体の密度',.7,1.3,.05,1,'g/cm³'),mass('m','物体の質量',3,2.7,5,.1)
],{
  vec:true,trace:true,axes:['底面の深さ','浮力'],yaw:-.56,pitch:.28,
  presets:[['一部が水中',{h:8}],['全体が水中',{h:20}],['さらに深く',{h:46}]],
  formula:'p = ρgh　　浮力 F = (p下 − p上) S = ρgV水中　　ばねばかり T = mg − F',
  note:'底面は10 cm四方、高さ20 cmの直方体を静かにつるします。圧力は大気圧からの差です。液面は一定に保ち、右下の同じ長さの棒で、重力と、ばねばかりの張力と浮力の和を比べます。水が押しのけられた量も示します。重力加速度は9.8 m/s²です。',
  quiz:['物体がすべて水中に入った後、10 cm下げると浮力は？','同じ大きさ',['増える','減る'],'上下の圧力が同じだけ増え、差は変わりません。'],
  task:['この直方体が受ける浮力を求めよう。',2,'水中部分の高さに底面積0.010 m²を掛けて排水体積を求め、液体の密度と g を掛けます。'],
  run({h,rho,m}){
    const a=g*rho*10*max(0,h-20),b=g*rho*10*h,F=(b-a)*.01,T=m*g-F,H=min(h,20);
    return {v:[['上面の水圧',a/1000,'kPa',3],['下面の水圧',b/1000,'kPa',3],['浮力',F,'N',2],['ばねばかり',T,'N',2]],
      extra:[['排水体積',H*.1,'L']],
      status:h>=20?'上面と下面の水圧は同じだけ増えます。排水体積と浮力は一定です。':h?'水中に入った体積が増えるほど、ばねばかりの読みは小さくなります。':'底面が水面に接したところです。まだ水を押しのけていません。',
      draw(d){
        const v=d.view(277,241,4.9),bottom=15-h,top=bottom+20;
        v.box([-29,-38,-20],[29,15,20],blue,.18);
        v.path([[-29,15,-20],[-29,15,20],[29,15,20],[29,15,-20],[-29,15,-20]],cyan,2);
        v.box([-5,bottom,-5],[5,top,5],gold,.95);
        if(H)v.box([-5,bottom,-5],[5,bottom+H,5],cyan,.46);
        v.line([0,43,0],[0,top,0],wire,2);if(abs(v.W[1])<.94)v.label('ばねばかり',[0,46,0],ink);
        if(d.vectors){
          for(const x of [-4,4])for(const z of [-4,4]){
            v.arrow([x,top+a/420,z],[x,top,z],hot,3);
            v.arrow([x,bottom-b/420,z],[x,bottom,z],blue,3)
          }
          v.arrow([12,bottom+9,0],[12,bottom+9+F*.92,0],green,5);if(F>.001&&abs(v.W[1])<.93)v.label('浮力',[20,bottom+10,0],green)
        }
        if(d.trace)v.axes([-23,-28,12],10);
        d.line(527,30,527,454,grid,2);d.text('上面・下面の水圧',562,43,ink,21,'left');
        d.bar(565,113,286,20,a/6500,'上面',hot,fmt(a/1000,2)+' kPa');d.bar(565,187,286,20,b/6500,'下面',blue,fmt(b/1000,2)+' kPa');
        d.dim(565+286*a/6500,229,565+286*b/6500,229,'',green);d.text('差  '+fmt((b-a)/1000,2)+' kPa',565,252,green,18,'left');
        d.rect(568,299,86,136,'#152f44',muted);d.rect(571,432-126*H/20,80,126*H/20,'#278db4',null,0,0);
        for(let i=0;i<=10;i++)d.line(654,432-12.6*i,654-(i%5?9:24),432-12.6*i,ink);
        d.text('排水量  '+fmt(.1*H)+' L',680,301,cyan,18,'left');
        d.bar(680,359,180,15,m*g/49,'重力',hot,fmt(m*g,1)+' N');
        d.bar(680,423,180,15,T/49,'張力',gold,fmt(T,1)+' N');
        if(d.trace&&F>0)d.rect(680+180*T/49,423,180*F/49,15,green);
        d.text('張力 ＋ 浮力 ＝ 重力',768,461,green,16)
      }}
  }
});
lab('M05','同じ台車を止めるとき、衝突時間を延ばすと？',[
 mass('m','台車の質量',1,.5,3,.1),r('v','衝突直前の速さ',2,6,.5,4,'m/s'),r('b','緩衝材のつぶれ幅',2,24,1,12,'cm')
],{
  len:s=>.02*s.b/s.v,start:.034,pace:.015,precision:4,vec:true,trace:true,restart:true,
  presets:[['薄い緩衝材',{b:4}],['厚い緩衝材',{b:20}],['停止まで見る',{},(s,u)=>u.duration]],
  formula:'Δt = 2d/v₀　　平均の力の大きさ = mv₀/Δt　　∫F dt = −mv₀',
  note:'右向きを正とし、衝突中の力の大きさを半周期の正弦波で近似します。台車は緩衝材を幅 d だけつぶして静止し、跳ね返りません。時刻0は接触直後です。グラフの縦軸は自動調整します。',
  quiz:['同じ運動量の台車を止める時間を2倍にすると平均の力は？','半分',['2倍','同じ'],'力積の大きさが同じなので、力の平均は時間に反比例します。'],
  task:['停止までに受ける平均の力の大きさを求めよう。',2,'衝突時間はつぶれ幅の2倍を初速で割ったものです。運動量の変化の大きさを衝突時間で割ります。'],
  run({m,v,b},t){
    const T=.02*b/v,z=clamp(t/T),avg=m*v/T,force=q=>-PI*.5*avg*sin(PI*q/T),speed=v*(1+cos(PI*z))/2,f=z+sin(PI*z)/PI;
    return {v:[['停止時間',T*1000,'ms',1],['瞬間の力',force(t),'N',1],['平均力の大きさ',avg,'N',1],['ここまでの力積',m*(speed-v),'N·s',3]],
      status:t>=T?'停止しました。緩衝材を替えても、初めの運動量が同じなら力積は同じです。':'橙色の面積がここまでの力積です。力は運動と反対の左向きです。',
      draw(d){
        const x=393-(1-f)*9*b;d.floor(28,304,402);
        d.rect(396,152,26,152,steel,wire);d.rect(x,198,396-x,96,'#7c543b',gold);
        d.spring(x,245,394,245,gold,6,31);d.cart(x-60,304,120,blue,fmt(m)+' kg');
        d.vec(x-60,190,x-60+speed*21,190,blue,4);d.vec(x-60,147,x-60+force(t)/avg*70,147,hot,4);
        d.text('力',43,148,hot,19,'left');d.text('速度',43,190,blue,19,'left');
        d.dim(393-b*9,343,393,343,'',gold);d.text('つぶれ幅 '+b+' cm',237,378,gold);
        if(d.trace)d.dash(393-b*9,208,393-b*9,348,muted);
        d.text('緩衝材による制動',221,60,ink,22);
        const q=d.chart(510,100,341,255,0,1000*T,-1.72*avg,0,'時刻 (ms)','台車が受ける力 (N)');
        const F=x=>force(x/1000);q.area(F,0,1000*t,hot+'65');q.plot(F,hot);q.mark(1000*t,force(t));
        if(d.trace){d.dash(510,q.Y(-avg),850,q.Y(-avg),gold,2);d.tag('平均',804,q.Y(-avg)-19,gold)}
        d.text('符号付き面積 ＝ 力積',675,443,hot,20)
      }}
  }
});

lab('M06','糸を水平に近づけると、ばねばかりの値は？',[
 r('w','下向きの力',1,10,.5,4,'N'),r('a','左の糸と水平の角度',5,85,1,40,'°'),r('b','右の糸と水平の角度',5,85,1,40,'°')
],{
 vec:true,trace:true,hint:'左右のばねばかりの端をドラッグ',presets:[['左右60°',{a:60,b:60}],['左右10°',{a:10,b:10}],['左右非対称',{a:25,b:65}]],
 formula:'T左 cosα = T右 cosβ　　T左 sinα + T右 sinβ = W',
 note:'輪の質量は無視します。2本の糸の角度に応じて、静止に必要な張力を計算します。各図内の矢印には共通の縮尺を使い、大きな力では自動的に縮小します。ばねの伸びは模式的です。',
 quiz:['左右対称にして、糸を水平に近づけると？','張力は増える','張力は減る','一定の鉛直成分を保つため、糸全体の張力が増えます。'],
 task:['左側の糸の張力を求めよう。',0,'成分のつり合いから、T左 = W cosβ / sin(α + β) です。'],
 run({w,a,b}){
   const A=a*rad,B=b*rad,L=w*cos(B)/sin(A+B),R=w*cos(A)/sin(A+B),k=224/(3+.9*max(6,w,L,R)),x=254,y=254;
   return {v:[['左の張力',L,'N'],['右の張力',R,'N'],['左の鉛直成分',L*sin(A),'N'],['右の鉛直成分',R*sin(B),'N']],
    status:'上向きの成分の和が '+fmt(w)+' N です。右の図で、3本の矢印の先端と始点がつながります。',
    draw(d,u){
      d.dash(31,y,478,y);d.dash(x,33,x,445,steel);
      for(const [sign,t,f,col,key] of [[-1,A,L,blue,'a'],[1,B,R,gold,'b']]){
        const X=x+sign*203*cos(t),Y=y-203*sin(t);
        d.line(x,y,X,Y,wire);d.local(x,y,sign===1?-t:t-PI,()=>{d.rect(82,-13,98,26,dark,col);const z=100+72*f/(f+6);d.spring(87,0,z,0,col,9,7,2);d.line(z,-10,z,10,col,3);d.line(z,0,178,0,col,2)});
        d.handle(X,Y,(i,j)=>u.set({[key]:atan2(max(0,y-j),max(0,sign*(i-x)))/rad}));
        d.text(fmt(t/rad,0)+'°',x+sign*80,y-28,col);
        if(d.vectors)d.arrow(x,y,x+sign*f*k*.73*cos(t),y-f*k*.73*sin(t),col,4)
      }
      d.line(x,y,x,422,wire);d.rect(x-15,320,30,90,dark,hot);d.spring(x,329,x,403,hot,9,9);d.vec(x,y,x,y+w*k*.73,hot,4);d.circle(x,y,12,dark,wire,4);
      d.text('W',x+39,386,hot);d.line(508,40,508,449,grid);
      const X=774,Y=234+w*k/2,x1=X-k*L*cos(A),y1=Y-k*L*sin(A),y2=Y-k*w;
      d.text('力の三角形',699,49);d.arrow(X,Y,x1,y1,blue,4);d.arrow(x1,y1,X,y2,gold,4);d.arrow(X,y2,X,Y,hot,4);
      if(d.trace){d.dash(x1,y1,X,y1,muted);d.dim(X+33,Y,X+33,y1,'',blue);d.dim(X+33,y1,X+33,y2,'',gold)}
      d.text('左の糸',610,415,blue,18);d.text('右の糸',724,415,gold,18);d.text('下向き',830,415,hot,18)
    }}
 }
});
lab('M07','ばねで押し合う2台。大きい力を受けるのは？',[
 mass('m','青の質量',1),mass('n','橙の質量',3),r('k','ばね定数',10,60,5,20,'N/m'),r('x','初めの圧縮量',5,25,1,20,'cm')
],{
 len:s=>2.8/sqrt(s.k*(1/s.m+1/s.n)),start:.145,pace:.11,vec:true,trace:true,
 presets:[['同じ質量',{m:2,n:2}],['青を軽く',{m:1,n:4}],['橙を軽く',{m:4,n:1}]],
 formula:'F青 = −kx　　F橙 = +kx　　a = F/m　　ω² = k(1/m青 + 1/m橙)',
 note:'質量を無視できるばねを台車の間に挟み、自然長で離れます。水平面は滑らかです。両端の力は質量ゼロのばねのつり合いで等しく、それぞれの反作用は台車がばねを押す力です。',
 quiz:['青い台車だけ軽くすると、ばねから受ける力は？','両方の大きさが等しい','青が大きくなる','同じ大きさの力でも軽い台車の加速度は大きくなります。'],
 task:['接触中の青の加速度を、右向きを正として求めよう。',2,'圧縮量は初期値に cos(ωt) を掛け、自然長以降はゼロです。力を質量で割ります。'],
 run({m,n,k,x},t){
   const w=sqrt(k*(1/m+1/n)),z=t*w,F=q=>k*x/100*max(0,cos(min(q*w,PI/2))),f=F(t),sep=x/100*(1-cos(min(z,PI/2))+max(0,z-PI/2));
   const l=340-510*sep*n/(m+n),r=560+510*sep*m/(m+n);
   return {v:[['青の力',-f,'N'],['橙の力',f,'N'],['青の加速度',-f/m,'m/s²'],['橙の加速度',f/n,'m/s²']],extra:[['圧縮量',f/k*100,'cm']],
    status:f>.0001?'ばねの両端で力が逆向きです。加速度の大きさは質量に反比例します。':'自然長でばねを離れ、2台はそれぞれ等速直線運動します。',
    draw(d){
      d.floor(40,187,820);d.cart(l,187,104,blue,m+' kg');d.cart(r,187,104,hot,n+' kg');
      if(z<=PI/2)d.spring(l+52,157,r-52,157,wire,12,14);
      d.vec(l,84,l-147*f/(k*x/100),84,blue,5);d.vec(r,84,r+147*f/(k*x/100),84,hot,5);
      d.text('青が受ける力',220,35,blue);d.text('橙が受ける力',670,35,hot);
      const T=2.8/w;
      for(const a of [0,1]){
        const B=k*x/100*(a?1/min(m,n):1)*1.15,p=d.chart(75+a*437,265,350,155,0,T,-B,B,'時刻 (s)',a?'加速度 (m/s²)':'力 (N)',{ny:2});
        for(const [sg,mass,col] of [[-1,m,blue],[1,n,hot]]){
          const fn=q=>sg*F(q)/(a?mass:1);
          if(d.trace)d.fade(.38,()=>p.plot(fn,col));p.plot(fn,col,3,0,t);p.mark(t,fn(t),col)
        }
      }
    }}
 }
});
lab('M08','引き始めから、摩擦力は一定？',[
 mass('m','質量',2,1,4),r('s','静止摩擦係数',.2,.8,.05,.5),r('k','動摩擦係数',.05,.75,.05,.3),r('f','引く力の増加率',2,10,.5,5,'N/s')
],{
 len:s=>s.s*s.m*g/s.f+1.12,start:1.45,pace:.65,vec:true,trace:true,
 adjust(s,key){if(key==='k'&&s.k>=s.s)s.s=+(s.k+.05).toFixed(2);else s.k=min(s.k,+(s.s-.05).toFixed(2))},
 presets:[['滑る直前',{},s=>s.s*s.m*g/s.f],['滑り出した直後',{},s=>s.s*s.m*g/s.f+.08],['初めから再生',{}]],
 formula:'静止中 f = F ≦ μₛ mg　　滑走中 f = μₖ mg　　ma = F − f',
 note:'引く力を時刻に比例して増やします。動摩擦係数は静止摩擦係数より小さく保ちます。位置の縮尺は、滑り出し後の移動が画面に収まるよう調整します。',
 quiz:['最大静止摩擦力より弱く引き続けたとき、摩擦力の大きさは？','引く力と同じ','常に最大静止摩擦力','静止している限り、水平方向の合力はゼロです。'],
 task:['今、物体に働いている摩擦力の大きさを求めよう。',1,'まず引く力と μₛ mg を比べます。滑り出した後は μₖ mg です。'],
 run({m,s,k,f},t){
   const B=s*m*g,T=B/f,dt=max(0,t-T),F=f*t,R=t<=T?F:m*g*k,dx=q=>(s-k)*g*q*q/2+f*q**3/(6*m),x=dx(dt);
   return {v:[['引く力',F,'N'],['摩擦力',R,'N'],['静止摩擦の上限',B,'N'],['移動距離',x,'m']],
    status:dt>0?'滑り出しました。動摩擦力は一定で、引く力との差が加速度を生みます。':'まだ静止しています。摩擦力が引く力に合わせて増えています。',
    draw(d){
      const X=183+440*x/dx(1.12),maxF=B+1.12*f;
      d.floor(50,176,801);block(d,X-57,90,114,85,blue,m+' kg');
      d.line(X+57,118,845,118,wire);d.spring(720,118,827,118,gold,9,11);
      d.vec(X,65,X+165*F/maxF,65,gold,5);d.vec(X,170,X-165*R/maxF,170,hot,5);
      d.text('摩擦力',68,211,hot,19,'left');d.text('引く力',828,79,gold);
      const z=d.chart(91,255,744,164,0,T+1.12,0,1.1*maxF,'時刻 (s)','力の大きさ (N)');
      if(d.trace){d.dash(z.X(T),255,z.X(T),420,wire);d.dash(91,z.Y(B),835,z.Y(B),steel)}
      z.plot(q=>q*f,gold,6,0,t);z.data([[0,0],[min(T,t),min(B,F)],...(dt>0?[[T,m*g*k],[t,m*g*k]]:[])],hot,3);z.mark(t,R,hot);z.point(t,F,gold,5);
      d.text(dt?'滑走中':'静止中',770,229,dt?hot:green,19)
    }}
 }
});
lab('M09','ばね定数は、グラフのどこから読める？',[
 r('k','ばね定数',10,50,5,20,'N/m'),r('m','おもりの合計',0,300,25,150,'g'),r('l','自然長',8,18,1,12,'cm'),
 action('25 g 追加',(s,u)=>u.set({m:s.m+25})),action('25 g 外す',(s,u)=>u.set({m:s.m-25}))
],{
 axes:['伸び','荷重'],trace:true,hint:'おもりの位置をドラッグ',
 presets:[['おもりなし',{m:0}],['100 g',{m:100}],['200 g',{m:200}]],
 formula:'F = kx　　弾性エネルギー U = kx²/2',
 note:'重力加速度は9.8 m/s²です。ばねの質量を無視し、おもりが静止した状態で測ります。グラフの横軸には自然長からの伸びを m で取ります。',
 quiz:['同じばねで荷重を2倍にすると、弾性エネルギーは？','4倍',['2倍','同じ'],'伸びが2倍になると三角形の底辺も高さも2倍になります。'],
 task:['ばねに蓄えられた弾性エネルギーを求めよう。',3,'伸び x = mg/k です。F–x グラフの三角形の面積 Fx/2 が仕事です。'],
 run({k,m,l}){
   const F=m*g*.001,x=F/k,Y=57+(l+x*100)*7;
   return {v:[['全長',l+x*100,'cm'],['伸び',x,'m',5],['荷重',F,'N',3],['弾性エネルギー',F*x/2,'J',5]],
    status:'横軸はばねの全長から自然長を引いた値です。荷重を変えて測定を記録し、傾きを求めましょう。',
    draw(d,u){
      d.floor(59,46,312);d.spring(157,56,157,Y,wire,12,21);d.ruler(303,57,303,407,50,1,'cm',0,muted,5,-1);
      d.dash(73,57+7*l,303,57+7*l,blue);d.text('自然長',95,57+7*l-21,blue,17);
      if(x>0)d.dim(229,57+7*l,229,Y,'',green);
      d.line(157,Y,302,Y,gold,2);d.line(157,Y,157,Y+18,wire,3);
      if(m)block(d,116,Y+15,82,40,gold,m+' g');
      d.handle(157,Y,(i,j)=>u.set({m:((j-57)/7-l)*10*k/g}));
      d.text('伸び',249,78,green,18);
      const z=d.chart(460,90,382,297,0,.32,0,3.2,'伸び (m)','荷重 (N)');
      if(d.trace){z.plot(v=>k*v,blue);z.area(v=>k*v,0,x,green+'55')}
      z.mark(x,F,gold);d.text('面積 ＝ 弾性エネルギー',651,461,green,18)
    }}
 }
});
lab('M10','全質量を保って、おもりを増やすと？',[
 mass('M','全質量',1,.5,2,.1),r('m','つるす質量',20,400,10,150,'g'),r('h','落下できる距離',.3,1,.05,.7,'m'),
 action('台車から10 g 移す',(s,u)=>u.set({m:s.m+10})),action('台車に10 g 戻す',(s,u)=>u.set({m:s.m-10}))
],{
 len:s=>sqrt(2*s.h*s.M/(.001*s.m*g)),start:.55,pace:.4,vec:true,trace:true,axes:['駆動力','加速度'],
 presets:[['50 g',{m:50}],['150 g',{m:150}],['300 g',{m:300}]],
 formula:'全体　Ma = mg　　台車　T = (M − m)a　　おもり　mg − T = ma',
 note:'糸は伸びず、滑車と糸の質量、摩擦は無視します。つるした質量 m は台車側から移します。おもりが最下点に達する直前までを表示します。',
 quiz:['つり下げたおもりが下へ加速しているとき、張力 T は？','mg より小さい',['mg と等しい','mg より大きい'],'おもりに下向きの合力が必要です。'],
 task:['台車を引く糸の張力を求めよう。',2,'全体を加速するのはおもりへの重力です。全体の加速度を求めて台車の質量を掛けます。'],
 run({M,m,h},t){
   m*=.001;const F=m*g,a=F/M,T=(M-m)*a,x=a*t*t/2;
   return {v:[['駆動力',F,'N',3],['加速度',a,'m/s²',3],['張力',T,'N',3],['移動距離',x,'m',3]],
    status:'全体を加速する力は、つるしたおもりの重力です。台車だけに注目すると、水平に引く力は張力です。',
    draw(d){
      const X=114+215*x,Y=159+215*x;
      d.floor(33,126,652);d.line(680,127,680,448,steel,5);
      d.cart(X,126,114,blue,fmt(M-m)+' kg');d.line(X+57,96,740,96,wire,3);
      wheel(d,740,122,26,x*12);d.line(766,122,766,Y,wire,3);
      block(d,724,Y,84,48,gold,fmt(m*1000,0)+' g');
      d.vec(X,41,X+45*T,41,green,4);d.vec(704,Y+22,704,Y+22-T*20,green,4);d.vec(832,Y+22,832,Y+22+F*20,hot,4);
      d.text('張力',632,44,green);d.text('mg',853,Y+14,hot);
      if(d.trace){d.dash(722,159+215*h,862,159+215*h,gold);d.dim(114,164,X,164,'',blue)}
      const z=d.chart(84,228,340,178,0,4,0,4/M,'駆動力 (N)','加速度 (m/s²)');
      z.plot(q=>q/M,blue);z.mark(F,a);d.text('全体の質量',555,262,muted);d.text(fmt(M)+' kg',555,306,ink,27);
      d.text('傾き ＝ 1 / M',555,369,blue)
    }}
 }
});

lab('M11','遮光時間から重力加速度をどう測る？',[
 r('h','遮光片の中心の落下距離',.1,1.5,.05,.8,'m'),r('l','遮光片の長さ',1,10,1,5,'cm'),grav
],{
 len:s=>sqrt(2*(s.h+s.l*.005)/s.g)+.015,start:.404,precision:4,pace:.075,trace:true,axes:['遮光片の中心の落下距離','平均の速さの2乗'],
 presets:[['落下させる',{}],['ゲート進入',{},s=>sqrt(2*(s.h-s.l*.005)/s.g)],['ゲート通過',{},s=>sqrt(2*(s.h+s.l*.005)/s.g)]],
 formula:'v平均 = ℓ/Δt　　短い遮光片では v平均² ≈ 2gh　　グラフの傾き ≈ 2g',
 note:'遮光片の中心を静かに離します。前端と後端の通過時刻を別々に計算します。右の点と測定値は通過完了時の値で、遮光中の時計だけが進みます。有限の長さのため v平均 は中心の瞬間速度とわずかに異なります。',
 quiz:['落下距離を4倍にすると、十分短い遮光片の遮光時間はおよそ？','半分',['4倍','4分の1'],'速さは距離の平方根に比例し、遮光時間は速さにほぼ反比例します。'],
 task:['遮光中の平均の速さを求めよう。',1,'遮光片の長さを、前端と後端がゲートを通る時刻の差で割ります。'],
 run({h,l,g},t){
   const L=l/100,a=sqrt(2*(h-L/2)/g),b=sqrt(2*(h+L/2)/g),v=L/(b-a),Y=57+220*h,y=57+110*g*t*t;
   return {v:[['遮光時間',1000*(b-a),'ms',3],['平均の速さ',v,'m/s',4],['平均の速さの2乗',v*v,'m²/s²',4],['g の推定値',v*v/(2*h),'m/s²',4]],
    status:t<a?'前端が光を遮ると計測が始まります。':t<b?'遮光中です。後端が通り過ぎるまでを測ります。':'通過しました。落下距離を変えて記録し、グラフの傾きを2で割りましょう。',
    draw(d){
      d.ruler(91,57,91,387,1.5,.05,'m');d.dash(99,57,344,57,muted);
      for(let i=0;i<2;i++)block(d,124+i*162,Y-16,52,32,steel);
      d.line(176,Y,t>=a&&t<b?206:286,Y,hot,3);
      if(d.trace)d.dash(232,57,232,445,muted);
      d.rect(207,y-L*110,50,L*220,gold,gold,1,1);d.circle(232,y,2,dark);
      d.text('光電ゲート',235,452,ink,18);d.text('計測中の時計',533,39,muted,19);d.text(fmt(1000*clamp(t-a,0,b-a),3)+' ms',734,39,green,27);
      const z=d.chart(460,121,378,265,0,1.6,0,36,'落下距離 (m)','平均の速さの2乗 (m²/s²)',{ny:3});
      if(d.trace)z.plot(x=>2*g*x,blue);z.mark(h,v*v);d.text('基準線  v² = 2gh',460,446,blue,18,'left')
    }}
 }
});
lab('M12','標的が同時に落ちるなら、どこを狙う？',[
 r('x','標的までの水平距離',3,12,.5,9,'m'),r('h','標的の高さ',2,7,.5,5,'m'),r('v','発射速度',3,25,.5,14,'m/s')
],{
 len:s=>min(hypot(s.x,s.h-1)/s.v,sqrt(2*s.h/g)),pace:.24,start:.54,trace:true,vec:true,hint:'点線の標的をドラッグ',
 presets:[['命中する速さ',{v:18}],['地面が先',{v:4}],['標的を上げる',{h:7,v:12}]],
 formula:'tanθ = (H − 1 m)/D　　t到達 = D/(v₀ cosθ)　　双方の落下量 = gt²/2',
 note:'発射位置の高さは1 mです。発射方向は標的の初期位置に合わせます。空気抵抗を無視し、命中または標的の着地で止めます。',
 quiz:['弾と標的が出会うまで、両者の重力による落下量は？','同じ','弾だけ小さい','重力がないときの位置から、どちらも同じだけ下がります。'],
 task:['地面を無視して、弾が標的と同じ水平位置に達する時間を求めよう。',1,'初めの直線距離を発射速度で割ります。'],
 run({x,h,v},t){
   const L=hypot(x,h-1),T=L/v,G=sqrt(2*h/g),D=q=>g*q*q/2,X=a=>90+54*a,Y=b=>443-54*b;
   const px=x*t/T,py=1+(h-1)*t/T,fall=D(t);
   return {v:[['照準の角度',atan2(h-1,x)/rad,'°'],['水平到達時間',T,'s',3],['標的の着地時刻',G,'s',3],['落下量',fall,'m']],
    status:t>=min(T,G)-1e-6?(T<=G?'命中。初めの標的の位置に向けると両者の落下量がそろいます。':'標的が先に地面に着きました。初速度を大きくして比べましょう。'):'白い破線は重力がない場合の進路です。緑の縦線の長さを比べてください。',
    draw(d,u){
      d.floor(32,456,837);d.line(X(0),Y(1),X(0),452,steel,15);
      d.dash(X(0),Y(1),X(x),Y(h));d.dash(X(x),Y(h),X(x),443,steel);
      d.handle(X(x),Y(h),(i,j)=>u.set({x:(i-90)/54,h:(443-j)/54},0,false),27);
      if(d.trace){d.path(seq(60,i=>{const f=t*i/59;return [X(x*f/T),Y(1+(h-1)*f/T-D(f))]}),gold,3);
        d.circle(X(px),Y(py),7,null,gold);d.dim(X(px),Y(py),X(px),Y(py-fall),'',green)}
      d.vec(X(x),Y(h),X(x),Y(h-fall),green,3);
      d.circle(X(x),Y(h-fall),17,hot,wire,3);d.circle(X(x),Y(h-fall),8,dark);d.ball(X(px),Y(py-fall),12,gold);
      d.text('照準線',71,50,wire,20,'left');d.text('弾',211,50,gold);d.text('標的',283,50,hot);d.text('重力による落下',417,50,green);
      d.text('発射点',45,348,muted,16,'left')
    }}
 }
});
lab('M13','力を斜めにしても、仕事は同じ？',[
 r('f','力の大きさ',1,20,1,10,'N'),r('x','右向きの変位',.5,5,.25,3,'m'),r('a','力の向き',0,180,1,35,'°')
],{
 vec:true,trace:true,hint:'力の矢印の先をドラッグ',
 presets:[['同じ向き',{a:0}],['直角',{a:90}],['逆向き成分あり',{a:135}]],
 formula:'W = F s cosθ　　変位方向の力 Fₓ = F cosθ',
 note:'右向きの変位を与えたときの、指定した一定の力による仕事です。物体は水平に拘束され、他の力の仕事は含みません。',
 quiz:['力を変位に垂直に作用させると、この力がする仕事は？','ゼロ',['最大の正の値','負の値'],'変位方向の力の成分がゼロです。'],
 task:['斜めの力がした仕事を求めよう。',2,'変位と力がなす角の余弦を使います。鈍角では仕事が負です。'],
 run({f,x,a}){
   const F=f*cos(a*rad),fy=f*sin(a*rad),W=F*x,X=265+10*F,Y=283-10*fy;
   return {v:[['水平成分',F,'N'],['鉛直成分',fy,'N'],['仕事',W,'J']],
    status:a===90?'直角です。力が働いていても、この力による仕事はゼロです。':a<90?'変位と水平成分は同じ向きです。正の仕事をします。':'水平成分は変位と逆向きです。負の仕事をします。',
    draw(d,u){
      d.floor(32,325,477);block(d,216,248,98,76,steel);d.line(49,283,494,283,muted);
      if(d.trace){d.dash(X,Y,X,283,gold);d.arc(265,283,58,-a*rad,0,muted)}
      d.vec(265,283,X,283,green,6);d.arrow(265,283,X,Y,gold,4);d.handle(X,Y,(i,j)=>u.set({a:atan2(max(0,283-j),i-265)/rad}));
      d.arrow(64,387,64+x*79,387,blue,5);d.text('変位 '+fmt(x)+' m',214,424,blue);
      d.text('力',98,42,gold);d.text('変位方向の成分',255,42,green);d.text(a+'°',289,215,wire,17);
      const z=d.chart(596,94,247,271,0,180,-f*x,f*x,'角度 (°)','仕事 (J)',{ny:2});z.plot(v=>f*x*cos(v*rad),blue);z.mark(a,W,W<0?hot:green);
      d.text('正',866,140,green);d.text('負',866,320,hot)
    }}
 }
});
lab('M14','変化する力の仕事は、どの面積？',[
 r('f0','出発点の力',-4,8,.5,4,'N'),r('f1','中間点の力',-4,8,.5,6,'N'),r('f2','終点の力',-4,8,.5,-3,'N'),r('x','台車の位置',0,6,.05,5.6,'m')
],{
 trace:true,hint:'グラフの3点を上下にドラッグ',
 presets:[['一定の力',{f0:4,f1:4,f2:4,x:5}],['仕事が相殺',{f0:4,f1:0,f2:-4,x:6}],['負の仕事',{f0:-2,f1:-4,f2:0,x:5}]],
 formula:'W = ∫ F(x) dx　　K = K₀ + W　　各区間の仕事 = (F始 + F終)Δx / 2',
 note:'質量2 kg、初めの運動エネルギー30 Jの台車です。各点間は直線で結びます。位置を指定して仕事と速さを読み取ります。右向きを正とします。',
 quiz:['力が途中で負に変わった後、運動エネルギーは？','右へ進む間は減る','負になる','グラフの横軸より下の部分は負の仕事です。'],
 task:['出発点から現在の位置までの合計の仕事を求めよう。',0,'3 m の前後で区切り、台形の符号付き面積を足します。'],
 run({f0,f1,f2,x}){
   const F=a=>a<=3?mix(f0,f1,a/3):mix(f1,f2,(a-3)/3),q=min(3,x),W=(f0+F(q))*q/2+(f1+F(x))*max(0,x-3)/2;
   return {v:[['仕事',W,'J'],['運動エネルギー',30+W,'J'],['速さ',sqrt(30+W),'m/s'],['今の力',F(x),'N']],
    status:'緑の面積は正、橙の面積は負です。合計 '+fmt(W)+' J が運動エネルギーの変化です。',
    draw(d,u){
      const z=d.chart(76,61,520,245,0,6,-5,9,'位置 (m)','力 (N)',{nx:6,ny:2});
      z.area(a=>max(0,F(a)),0,x,green+'66');z.area(a=>min(0,F(a)),0,x,hot+'88');
      z.plot(F,wire,3);z.mark(x,F(x));
      [0,3,6].forEach((a,i)=>{z.point(a,F(a),gold);d.handle(z.X(a),z.Y(F(a)),(_,b)=>u.set({['f'+i]:9-14*(b-z.y)/z.h}),23)});
      d.floor(31,449,620);d.cart(z.X(x),449,81,blue,'2 kg');
      if(d.trace)d.dash(z.X(x),z.Y(F(x)),z.X(x),392,blue);
      d.bar(661,130,201,29,30/80,'初め',muted,'30 J');d.bar(661,222,201,29,(30+W)/80,'現在',blue,fmt(30+W)+' J');
      d.text('運動エネルギー',760,53);d.text('増える面積',758,329,green,19);d.text('減る面積',758,375,hot,19);
    }}
 }
});
lab('M15','板を強く引くと、上の箱はいつ滑る？',[
 mass('m','上の箱の質量',1),mass('M','下の板の質量',2),r('mu','静止摩擦係数',.1,.8,.05,.35),r('F','板を引く力',0,32,.5,15,'N')
],{
 len:1.4,pace:.5,start:.68,vec:true,trace:true,
 presets:[['一体で動く',{F:6,m:1,M:2,mu:.35}],['滑り出す',{F:15,m:1,M:2,mu:.35}],['滑りにくくする',{mu:.7,F:15}]],
 formula:'一体なら a = F/(M + m)　　限界 F = μₛ(M + m)g　　滑るとき f = μₖmg',
 note:'床は滑らかで、下の板は十分長いとします。動摩擦係数は静止摩擦係数の0.8倍と仮定します。重心位置の差を見やすくするため、条件ごとに水平縮尺を調整します。',
 quiz:['下の板を右に引いて滑り出したとき、上の箱に働く摩擦力は？','右向き','左向き','上の箱は板に対して左へ滑るので、箱への摩擦力は右向きです。'],
 task:['滑り出さない範囲での引く力の最大値を求めよう。',0,'上の箱に必要な力 ma と、最大静止摩擦力を比べます。'],
 run({m,M,mu,F},t){
   const lim=mu*(m+M)*g,slip=F>lim,f=slip?.8*mu*m*g:F*m/(M+m),a=f/m,A=(F-f)/M;
   const k=294/max(A,2),X=219+.5*k*a*t*t,Y=219+.5*k*A*t*t;
   return {v:[['引く力の限界',lim,'N'],['箱の加速度',a,'m/s²'],['板の加速度',A,'m/s²'],['ずれ',.5*(A-a)*t*t,'m']],
    status:slip?'箱は板に対して左に滑ります。床から見れば、箱も右向きに加速しています。':'静止摩擦力で箱と板が一体になって動きます。速度は同じです。',
    draw(d){
      d.floor(30,298,825);
      block(d,X-64,124,128,94,blue,m+' kg');block(d,Y-365,222,560,74,steel);d.text(M+' kg',Y+94,263);for(let j=0;j<14;j++)d.line(Y+165-40*j,283,Y+165-40*j,294,muted);
      d.line(Y,228,Y,286,gold,4);d.line(X,139,X,211,blue,2);
      if(d.trace){d.dash(219,77,219,327);d.dash(X,218,X,357,blue);d.dash(Y,298,Y,357,gold);d.dim(X,348,Y,348,'',green)}
      d.vec(X,202,X+9*f,202,green,5);d.vec(X,237,X-9*f,237,hot,5);d.vec(Y+195,256,Y+195+4*F,256,gold,5);
      d.text('箱への摩擦力',163,48,green);d.text('板への摩擦力',458,48,hot);d.text('引く力',762,48,gold);
      const mF=max(32,lim*1.15);d.bar(91,420,718,19,F/mF,'引く力',gold,fmt(F)+' N');
      d.line(91+718*lim/mF,405,91+718*lim/mF,451,hot,3);
      d.text('滑り出す境目',91+718*lim/mF,464,hot,17)
    }}
 }
});

lab('M16','台車が分かれた後、重心はどこを通る？',[
 mass('m','青の質量',1),mass('M','橙の質量',2),r('v','分裂前の速度',-.8,1.5,.1,.8,'m/s'),r('dv','分離後の相対速度',.5,3,.1,2,'m/s')
],{
 len:3.8,pace:.8,start:2.5,trace:true,vec:true,
 presets:[['重心が静止',{v:0}],['走りながら分裂',{v:.8}],['分裂の瞬間',{},1]],
 formula:'m v青 + M v橙 = (m+M)v₀　　v橙 − v青 = u　　xG = (m x青 + M x橙)/(m+M)',
 note:'分裂時刻は1秒です。外から水平力は働きません。2台の中心間隔は初めから一定の長さがあり、ばねの働く時間は無視します。位置は分裂前の重心の初期位置を原点に測ります。',
 quiz:['重い方の台車がゆっくり分かれても、重心の速度は？','分裂前と同じ','軽い台車に近づく','系全体の運動量と全質量はどちらも変わりません。'],
 task:['分裂後の青い台車の速度を求めよう。',1,'運動量保存と相対速度の条件から、v青 = v₀ − Mu/(m+M) です。'],
 run({m,M,v,dv},t){
   const a=v-M*dv/(m+M),b=v+m*dv/(m+M),X=q=>v*q,L=q=>X(q)-M/(m+M)*(.95+max(0,q-1)*dv),R=q=>X(q)+m/(m+M)*(.95+max(0,q-1)*dv);
   const lo=min(L(0),L(1),L(3.8))-.6,hi=max(R(0),R(1),R(3.8))+.6,px=x=>64+768*(x-lo)/(hi-lo),width=min(91,.89*768/(hi-lo));
   return {v:[['重心の位置',X(t),'m'],['分裂後の青の速度',a,'m/s'],['分裂後の橙の速度',b,'m/s'],['全運動量',(m+M)*v,'kg·m/s']],
    status:t<1?'2台が一緒に動いています。1秒でばねを解放します。':'黄の点が重心です。青と橙の速度が変わっても重心のグラフは折れ曲がりません。',
    draw(d){
      d.floor(25,169,847);
      d.cart(px(L(t)),169,width,blue);d.cart(px(R(t)),169,width,hot);
      d.text(m+' kg',px(L(t))-26,79,blue,17);d.text(M+' kg',px(R(t))+26,79,hot,17);
      d.dash(px(X(t)),49,px(X(t)),196,gold);d.ball(px(X(t)),52,9,gold);
      d.vec(px(L(t)),106,px(L(t))+(t<1?v:a)*28,106,blue);d.vec(px(R(t)),106,px(R(t))+(t<1?v:b)*28,106,hot);
      const z=d.chart(90,252,728,163,0,3.8,lo,hi,'時刻 (s)','位置 (m)',{ny:2});d.dash(z.X(1),239,z.X(1),417);d.text('分裂',z.X(1),222,muted,17);
      d.text('重心',770,218,gold);
      for(const [f,col] of [[L,blue],[R,hot],[X,gold]]){if(d.trace)d.fade(.35,()=>z.plot(f,col));z.plot(f,col,3.5,0,t);z.point(t,f(t),col)}
    }}
 }
});
lab('M17','10往復を測って、重力加速度を求めよう',[
 r('l','支点から重心まで',.2,1.5,.05,.8,'m'),r('a','振り出す角度',3,40,1,10,'°'),grav
],{
 len:s=>10*period(s),continuous:true,start:1.2,pace:1,trace:true,axes:['支点から重心まで','周期の2乗'],
 presets:[['10往復を測る',{},0,true,true],['10往復で停止',{},s=>10*period(s)],['大きな振れ角',{a:38}]],
 formula:'小さな振れ角で T ≈ 2π√(ℓ/g)　　g推定 = 4π²ℓ/T²',
 note:'単振り子の周期は有限振幅の楕円積分を算術幾何平均で評価します。角度の表示には第3高調波までの近似を使います。測定値は10往復時の予測値です。支点の摩擦と空気抵抗はありません。',
 quiz:['小振幅で振り子の長さを4倍にすると周期は？','2倍',['4倍','同じ'],'周期は長さの平方根に比例します。'],
 task:['10往復の時間から周期を求めよう。',1,'10往復の時間を10で割ります。小振幅近似からのずれも確認しましょう。'],
 run(s,t){
   const {l,a,g}=s,T=period(s),p=t*tau/T,A=a*rad,q=A*cos(p)+A**3*(cos(p)-cos(3*p))/192,L=226*l;
   return {v:[['10往復の時間',10*T,'s',3],['周期',T,'s',4],['周期の2乗',T*T,'s²',4],['g の推定値',4*PI*PI*l/(T*T),'m/s²',4]],
    status:'完了した往復は '+floor(t/T+1e-7)+' 回です。'+(a>15?'角度が大きくなると周期が延び、小振幅の式で求めた g は小さく出ます。':'長さを変えて記録し、周期の2乗のグラフを確認しましょう。'),
    draw(d){
      d.floor(101,48,303);d.circle(250,58,7,wire);d.dash(250,58,250,413);
      if(d.trace)d.arc(250,58,L,PI/2-A,PI/2+A,steel,3);
      d.line(250,58,250+L*sin(q),58+L*cos(q),wire,3);d.ball(250+L*sin(q),58+L*cos(q),17,gold);
      d.text('ℓ = '+fmt(l)+' m',108,96,blue);d.text('経過 '+fmt(t,2)+' s',232,453,green,22);
      d.text('往復回数',557,55,muted,17,'left');
      for(let i=0;i<10;i++)d.circle(559+31*i,94,10,i+1<=t/T+1e-7?green:steel);
      const z=d.chart(553,164,296,230,0,1.6,0,1.6*41/g,'長さ (m)','周期の2乗 (s²)');
      if(d.trace)z.plot(x=>4*PI*PI*x/g,blue);z.mark(l,T*T);d.text('青線は小振幅の近似',686,462,blue,17)
    }}
 }
});
function period({a,l,g}){
 let x=1,y=cos(a*rad/2);for(let i=0;i<6;i++)[x,y]=[(x+y)/2,sqrt(x*y)];
 return tau*sqrt(l/g)/x
}
lab('M18','速さが一定でも、加速度が生じるのは？',[
 r('R','半径',.5,3,.1,1.5,'m'),r('v','速さ',1,4,.1,2,'m/s'),r('dt','二時刻の差',.01,.38,.01,.32,'s')
],{
 len:s=>tau*s.R/s.v,continuous:true,start:.35,pace:.42,trace:true,vec:true,
 presets:[['間隔を広げる',{dt:.38},.3],['間隔を縮める',{dt:.04},.3],['回転する',{}]],
 formula:'Δθ = vΔt/R　　|Δv| = 2v sin(Δθ/2)　　|Δv|/Δt → v²/R',
 note:'水平面で反時計回りに運動します。左右の速度矢印は同じ大きさです。速度差の矢印は時刻の中点での中心方向を向きます。円の半径は表示を自動調整しています。',
 quiz:['同じ速さのまま半径を2倍にすると、向心加速度は？','半分',['同じ','2倍'],'向心加速度の大きさは v²/R です。'],
 task:['瞬間の向心加速度の大きさを求めよう。',3,'速さを2乗して半径で割ります。'],
 run({R,v,dt},t){
   const a=v*t/R,b=a+v*dt/R,dv=2*v*sin((b-a)/2),pt=q=>[222+143*cos(q),246-143*sin(q)],tip=([x,y],q,k)=>[x-k*sin(q),y-k*cos(q)];
   return {v:[['角速度',v/R,'rad/s'],['速度差の大きさ',dv,'m/s',3],['平均加速度の大きさ',dv/dt,'m/s²',3],['向心加速度',v*v/R,'m/s²',3]],
    status:'2本の速度を同じ始点に移しました。橙の矢印は最初の速度の先端から、次の速度の先端に向かいます。',
    draw(d){
      d.circle(222,246,143,null,steel,3);d.circle(222,246,4,wire);d.line(448,35,448,450,grid);
      d.text('円周上の2点',223,28);d.text('始点をそろえた速度',675,28);
      for(const [q,col] of [[a,blue],[b,gold]]){
        const p=pt(q);if(d.trace)d.dash(222,246,...p,col);d.ball(...p,9,col);d.arrow(...p,...tip(p,q,20*v),col,3.5);
        d.arrow(676,246,...tip([676,246],q,35*v),col,4)
      }
      d.arrow(...tip([676,246],a,35*v),...tip([676,246],b,35*v),hot,4);
      const mid=pt((a+b)/2);d.vec(...mid,mix(mid[0],222,.67),mix(mid[1],246,.67),hot,4);
      d.text('初めの速度',150,455,blue);d.text('次の速度',310,455,gold);d.text('速度差 Δv',678,455,hot)
    }}
 }
});
// Integrate θ from the lowest point. A slack string cannot push. Stop on renewed contact.
const verticalCache=new Map();
function vertical(s){
  const key=[s.R,s.v,s.rod].join();
  if(verticalCache.has(key))return verticalCache.get(key);
  const {R,v,rod}=s,dt=.0008,points=[];let a=0,w=v/R,free=null,cycle=0;
  // 糸がたるまなければ、最下点を同じ向きに通過する時刻から周期を求める。
  for(let i=0;i<=20000;i++){
    let t=i*dt,x=R*sin(a),y=-R*cos(a),vx=R*w*cos(a),vy=R*w*sin(a),N=R*w*w+g*cos(a);
    if(!rod&&N<0&&!free)free={t,x,y,vx,vy};
    if(free){
      const h=t-free.t;x=free.x+h*free.vx;y=free.y+h*free.vy-g*h*h/2;vx=free.vx;vy=free.vy-g*h;N=0;
      if(h>.004&&hypot(x,y)>R+1e-5)break;
    }
    if(i&&!free&&!cycle&&points[i-1].x<0&&x>=0&&y<0&&vx>0){
      cycle=t-dt*x/(x-points[i-1].x);
    }
    points.push({t,x,y,vx,vy,N,slack:!!free});
    if(cycle&&i>=5000)break;
    w-=sin(a)*g/R*dt/2;a+=w*dt;w-=sin(a)*g/R*dt/2;
  }
  const data={points,dt,end:free?points.at(-1).t:min(4,points.at(-1).t),free,cycle};
  if(verticalCache.size>6)verticalCache.clear();verticalCache.set(key,data);return data
}
lab('M19','円の途中で糸がたるむのはいつ？',[
 c('rod','支え方','糸|軽い棒'),r('v','最下点の速さ',2,8,.1,6.5,'m/s'),r('R','半径',.6,1.4,.1,1,'m'),mass('m','質量',1)
],{
 len:s=>vertical(s).end,continuous:s=>!!vertical(s).cycle,pace:.3,start:.77,vec:true,trace:true,
 presets:[['糸がたるむ',{v:6.5,R:1,rod:0}],['同じ速さで棒に',{v:6.5,R:1,rod:1}],['糸で一周',{v:7.5,R:1,rod:0}]],
 formula:'中心向きの力 N = m(v²/R + g cosθ)　　糸で一周する条件 v底 ≧ √(5gR)',
 note:'角度は最下点から測り、中心向きを正とします。糸の張力がゼロを下回ると放物運動に切り替え、張り直す直前で終了します。棒は圧縮力も伝えます。角運動を0.0008秒間隔で数値積分します。',
 quiz:['最高点で中心向きの力が負でなければ円軌道を保てない場合は？','棒だけが軌道を保てる','糸だけが軌道を保てる','棒は物体を外向きに押せます。糸の張力は負になりません。'],
 task:['糸をたるませずに一周できる最下点の最小速度を求めよう。',3,'最高点で張力がゼロになる極限とエネルギー保存を組み合わせます。'],
 run(s,t){
   const {R,m,rod}=s,{points,dt,end,free,cycle}=vertical(s);
   const sample=time=>points[min(points.length-1,round((cycle&&time>end?time%cycle:time)/dt))];
   const q=sample(t),left=max(0,t-end),X=x=>236+166*x/R,Y=y=>245-166*y/R;
   return {v:[['速さ',hypot(q.vx,q.vy),'m/s'],['中心向きの支える力',m*q.N,'N'],['最下点からの高さ',q.y+R,'m'],['糸で一周する下限',sqrt(5*g*R),'m/s']],
    status:q.slack?'糸がたるみ、重力だけで放物線を描きます。':q.N<0?'支える力が負です。棒が外向きに押しています。':(rod?'棒':'糸')+'が物体を中心へ引いています。',
    draw(d){
      d.dashed(()=>d.circle(236,245,166,null,steel),6);
      if(d.trace)d.path(seq(212,j=>{const z=sample(left+(t-left)*j/211);return [X(z.x),Y(z.y)]}),blue,3);
      const x=X(q.x),y=Y(q.y);
      if(q.slack){
        const h=sqrt(max(0,166**2-hypot(x-236,y-245)**2))/2,a=atan2(y-245,x-236);
        d.path([[236,245],[(236+x)/2-h*sin(a),(245+y)/2+h*cos(a)],[x,y]],muted)
      }else d.line(236,245,x,y,wire,rod?8:2.5);
      d.circle(236,245,7,gold);d.ball(x,y,14,hot);d.vec(x,y,x+q.vx*9,y-q.vy*9,gold);
      d.vec(x,y,x-q.x/R*clamp(q.N*4,-90,90),y+q.y/R*clamp(q.N*4,-90,90),green,4);
      const high=m*(s.v*s.v/R+g)*1.05,p=d.chart(521,94,319,270,left,left+end,-m*g,high,'時刻 (s)','支える力 (N)',{ny:3});
      p.data(seq(280,j=>{const x=left+(t-left)*j/279;return [x,sample(x).N*m]}),green,3);p.mark(t,m*q.N);
      if(free&&d.trace)d.dash(p.X(free.t),94,p.X(free.t),364,hot);
      d.text('正は引く力、負は押す力',667,442,green,18)
    }}
 }
});
lab('M20','糸の端を引いた分だけ、おもりも上がる？',[
 r('a','自由端の下向き加速度',.1,1,.1,.6,'m/s²'),c('p','滑車の種類','動滑車を使う|定滑車だけ')
],{
 len:2.2,start:1.6,pace:.7,vec:true,trace:true,presets:[['動滑車',{p:0}],['定滑車',{p:1}]],
 formula:'動滑車　2Δy = Δx　　2v荷 = v端　　2a荷 = a端',
 note:'糸の伸びと太さを無視し、巻き付いている部分の長さは一定です。自由端の下向きと荷の上向きをそれぞれ正に取ります。',
 quiz:['動滑車を使い、糸の自由端を1 m下げると荷は？','0.5 m 上がる',['1 m 上がる','2 m 上がる'],'支える2区間が同じだけ短くなります。'],
 task:['おもりが上がった距離を求めよう。',1,'静止から自由端が動いた距離を求め、荷を支える糸の本数で割ります。'],
 run({p,a},t){
   const n=p?1:2,x=a*t*t/2,y=x/n,u=313-81*y,v=137+81*x;
   return {v:[['自由端の変位',x,'m'],['荷の変位',y,'m'],['荷の速さ',a*t/n,'m/s'],['荷の加速度',a/n,'m/s²']],
    extra:[['自由端の速さ',a*t,'m/s']],
    status:p?'定滑車では糸の向きだけが変わり、変位の大きさは同じです。':'青と緑の2区間が同じだけ短くなり、その合計だけ橙の区間が長くなります。',
    draw(d){
      d.floor(56,27,463);d.line(301,33,301,89,wire,5);wheel(d,301,89,34,81*x/34);
      if(!p){
        d.line(181,34,181,u,green,4);wheel(d,224,u,43,81*y/43);
        d.arc(224,u,43,0,PI,gold,3);d.line(267,u,267,89,blue,4);d.line(224,u,224,u+60,wire,5)
      }else d.line(267,u+60,267,89,blue,4);
      const cx=p?267:224;
      block(d,cx-44,u+60,88,48,gold,'荷');d.arc(301,89,34,PI,tau,wire,4);d.line(335,89,335,v,hot,4);d.circle(335,v,8,hot);
      d.vec(365,v,365,v+44*a*t,hot,4);d.vec(121,u+66,121,u+66-44*a*t/n,green,4);
      if(d.trace){d.dash(78,373,312,373);d.dash(333,137,449,137);d.dim(417,137,417,v,'',hot)}
      d.text('自由端',428,99,hot,19);d.text('各区間の長さの変化',672,74);
      d.bar(533,158,305,22,x/2.5,'伸びる区間',hot,fmt(x)+' m');
      d.bar(533,250,305,22,y/2.5,'縮む区間 ①',blue,fmt(y)+' m');
      if(!p)d.bar(533,335,305,22,y/2.5,'縮む区間 ②',green,fmt(y)+' m');
      d.text(p?'Δx = Δy':'Δx = 2Δy',683,419,gold,26)
    }}
 }
});

lab('M21','斜面の台を固定しないと、重心は動く？',[
 c('fix','台の状態','自由に動く|固定'),mass('M','台の質量',2),mass('m','小球の質量',1),r('a','斜面の角度',15,48,1,30,'°')
],{
 len:s=>sqrt(2*3/accel(s)),start:.73,pace:.33,vec:true,trace:true,
 presets:[['自由な台',{fix:0}],['固定した台',{fix:1}],['軽い台',{fix:0,M:.5,m:2}]],
 formula:'a相対 = g sinθ (M+m)/(M+m sin²θ)　　ΔX台 = −m s cosθ/(M+m)',
 note:'斜辺の長さは3 mで台は一様な直角三角形です。小球は回転しない質点とし、床と斜面は滑らかです。固定時の相対加速度は g sinθ で、水平外力が働きます。',
 quiz:['滑らかな床で自由な台に載せた球が右へ滑ると、系の重心の水平位置は？','変わらない','右へ移る','系全体には水平方向の外力が働きません。'],
 task:['小球の台に対する斜面方向の加速度を求めよう。',0,'固定台では g sinθ、自由な台では台の水平加速度も含めます。'],
 run(s,t){
   const {m,M,a,fix}=s,A=a*rad,b=accel(s),l=min(3,b*t*t/2),D=l*cos(A),X=fix?0:-m*D/(m+M),x=X+D,cm=X+m*D/(m+M);
   const scale=126,z=fix?230:425,k=z+X*scale,h=3*sin(A)*scale,w=3*cos(A)*scale,px=z+x*scale,py=379-h+l*sin(A)*scale;
   const G=z+(w*M/3)/(m+M);
   return {v:[['斜面方向の相対加速度',b,'m/s²'],['台の変位',X,'m'],['球の水平変位',x,'m'],['重心の水平変位',cm,'m']],
    status:fix?'台を固定する力が外から働くので、全体の重心は右へ動きます。':'台は左へ、小球は右へ。黄色い重心の水平位置は変わりません。',
    draw(d){
      d.floor(32,383,837);d.poly([[k,381-h],[k+w,381],[k,381]],'#194965',blue,3);
      if(d.trace)d.dashed(()=>d.path([[z,381],[z,381-h],[z+w,381]],muted,1.6));d.ball(px+13*sin(A),py-13*cos(A),13,hot);
      d.text(M+' kg',k+w*.22,358,ink,19);d.text(m+' kg',px,py-45,hot,18);
      d.vec(k+w*.52,412,k+w*.52+X*65,412,blue,4);d.vec(px,py-71,px+x*59,py-71,hot,4);
      d.dash(G,51,G,444,muted);d.line(G+scale*cm,61,G+scale*cm,440,gold,2);d.circle(G+scale*cm,61,8,gold);
      d.text('重心',G+scale*cm,29,gold);d.text('初めの重心の水平位置',G,462,muted,17);
      d.text(fix?'固定':'摩擦なし',120,418,green)
    }}
 }
});
function accel({m,M,a,fix}){const f=sin(a*rad);return g*f*(fix?1:(m+M)/(M+m*f*f))}
function ballistic({m,M,v,l}){
 const V=m*.001*v/(M+m*.001),h=V*V/(2*g),A=acos(1-h/l),w=sqrt(g/l),K=sin(A/2);
 const f=q=>1/(w*sqrt(1-(K*sin(q))**2)),N=120,T=[0];
 for(let i=1;i<=N;i++)T.push(T.at(-1)+PI/(2*N)*f((i-.5)*PI/(2*N)));
 const angle=t=>{let j=1;while(j<N&&T[j]<t)j++;const u=clamp((t-T[j-1])/(T[j]-T[j-1]));return 2*asin(K*sin((j-1+u)*PI/(2*N)))};
 return {V,h,A,angle,T:T.at(-1)}
}
lab('M22','衝突と上昇で、使う保存則は同じ？',[
 r('m','小球の質量',10,60,5,40,'g'),mass('M','受け皿の質量',.6,.5,1.5,.05),r('v','小球の速さ',10,30,1,25,'m/s'),r('l','振り子の長さ',.8,1.5,.1,1,'m')
],{
 len:s=>.5+ballistic(s).T,start:.79,pace:.2,precision:4,trace:true,vec:true,
 presets:[['衝突直前',{},.4999],['衝突直後',{},.5],['最高点',{},s=>.5+ballistic(s).T],['全過程',{}]],
 formula:'衝突　mv = (M+m)V　　上昇　(M+m)V²/2 = (M+m)gh',
 note:'小球は受け皿に埋まり、一体になります。時刻0.5秒が衝突です。接近中は進行方向の距離だけ縮尺を圧縮し、衝突後は円弧に沿った振り子の運動を計算します。',
 quiz:['衝突して一体になる前後で保存されるのは？','水平方向の運動量','運動エネルギー','完全非弾性衝突では運動エネルギーの一部が内部エネルギーなどに変わります。'],
 task:['一体となった直後の速さを求めよう。',0,'小球の質量を kg に直し、衝突前の運動量を合計質量で割ります。'],
 run(s,t){
   const {m,M,v,l}=s,{V,h,A,angle}=ballistic(s),a=angle(max(t-.5,0)),H=l*(1-cos(a)),E=.5*(M+m*.001)*V*V;
   const x=273+292*sin(a),y=367-292*(1-cos(a)),hit=t>=.5,ratio=H/h;
   return {v:[['衝突直後の速さ',V,'m/s',3],['衝突前の運動量',.001*m*v,'kg·m/s',3],['上昇高さ',100*H,'cm',2],['最高点の高さ',100*h,'cm',2]],
    status:hit?'上昇中は、衝突直後の運動エネルギーが重力による位置エネルギーへ移ります。':'衝突時に水平運動量が保存されます。衝突直後の速さに注目しましょう。',
    draw(d){
      d.floor(181,56,190);d.line(273,60,273,75,wire,4);d.circle(273,75,6,green);d.line(273,75,x,y,wire,3);
      if(d.trace){d.arc(273,75,292,PI/2-A,PI/2,steel);d.dash(95,367,580,367)}
      block(d,x-32,y-31,64,62,blue);
      if(!hit){d.ball(39+400*t,367,12,gold);d.vec(39+400*t,330,39+400*t+v*2,330,gold)}
      else{d.ball(x-16,y,10,gold);d.vec(x,y-42,x+60*V*sqrt(max(0,1-ratio))*cos(a),y-42-60*V*sqrt(max(0,1-ratio))*sin(a),gold)}
      d.dim(575,y,575,367,'',green);d.text('衝突前',114,123,hit?steel:gold);
      d.text('衝突後のエネルギー',739,92,ink,20);
      d.bar(622,179,240,21,hit?1-ratio:0,'運動',blue,fmt(hit?E*(1-ratio):0)+' J');
      d.bar(622,268,240,21,hit?ratio:0,'位置',green,fmt(hit?E*ratio:0)+' J');
      d.text('衝突で減る運動エネルギー',742,345,muted,16);d.text(fmt(.0005*m*v*v-E)+' J',735,383,hot,24);
      d.text(hit?'② 一体となって上昇':'① 小球が水平に進入',300,448,hit?green:gold)
    }}
 }
});
function bounce(h,e,n){const T=sqrt(2*h/g);return T*(1+2*e*(1-e**(n-1))/(1-e)+e**n)}
lab('M23','跳ね返る高さの比と反発係数は同じ？',[
 r('h','最初の高さ',.5,3,.1,2,'m'),r('e','反発係数',.2,.95,.01,.75),c('n','読み取る最高点','1回目|2回目|3回目|4回目')
],{
 len:s=>bounce(s.h,s.e,4),start:1.02,pace:.56,trace:true,axes:['反発係数','高さの比'],
 presets:[['あまり弾まない床',{e:.4}],['よく弾む床',{e:.88}],['選んだ最高点',{},s=>bounce(s.h,s.e,s.n+1)]],
 formula:'hₙ = e² hₙ₋₁　　e = √(hₙ/hₙ₋₁)',
 note:'静かに落とし、衝突の直前と直後の速さの比を一定とします。各最高点の高さは球の中心の上昇量です。空気抵抗は無視します。',
 quiz:['反発係数0.5の床では、跳ね返る高さは前の何倍？','0.25倍',['0.5倍','0.75倍'],'衝突直後の速さが半分なら、上がる高さは4分の1です。'],
 task:['指定した回の跳ね返りの最高点を求めよう。',2,'初めの高さに e² を衝突の回数だけ掛けます。'],
 run({h,e,n},t){
   const H=i=>h*e**(2*i),T=sqrt(2*h/g),L=bounce(h,e,4);
   function y(z){
     if(z<=T)return h-g*z*z/2;
     for(let i=1;i<=4;i++){
       const dt=z-bounce(h,e,i);if(dt<=T*e**i+1e-6)return max(0,H(i)-g*dt*dt/2)
     }return 0
   }
   return {v:[['今の高さ',y(t),'m',4],['一つ前の高さ',H(n),'m',5],['選んだ最高点',H(n+1),'m',5],['高さの比',e*e,'',4]],
    status:'反発係数は速さの比です。選んだ最高点の高さは前の '+fmt(100*e*e,2)+' % です。',
    draw(d){
      d.floor(38,422,270);d.ruler(98,405,98,60,3,.1,'m');d.ball(197,405-115*y(t),16,gold);
      if(d.trace)for(let i=0;i<=4;i++)d.dash(120,405-115*H(i),292,405-115*H(i),i===n+1?gold:steel);
      const z=d.chart(381,79,449,294,0,L,0,3.1,'時刻 (s)','高さ (m)',{ny:3});z.plot(y,steel,2,0,L,460);z.plot(y,blue,3,0,t,390);
      for(let i=1;i<=4;i++)z.point(bounce(h,e,i),H(i),n+1===i?gold:wire,n+1===i?8:4);
      z.mark(t,y(t),green);d.text('選択した回の最高点',491,449,gold,18);d.text('現在の位置',739,449,green,18)
    }}
 }
});
lab('M24','氷が融けると、水位は変わる？',[
 c('type','氷の置き方','水に浮かべる|外の台に置く'),r('m','初めの氷の質量',50,300,10,200,'g'),r('f','融けた割合',0,100,1,45,'%')
],{
 trace:true,presets:[['融ける前',{f:0}],['半分',{f:50}],['全部融けた',{f:100}]],
 formula:'浮いているとき ρ水 V排水 = m氷　　融けた水の体積 = m融解/ρ水',
 note:'底面積100 cm²、水深8 cmの直方体容器を考えます。水の密度は1.00 g/cm³、氷の密度は0.92 g/cm³です。水温による密度変化と蒸発は無視します。図の横幅は模式的です。',
 quiz:['水に浮く純粋な氷がすべて融けると、水位は？','変化しない',['上がる','下がる'],'氷が初めに押しのけた水の体積と、融けてできた水の体積が同じです。'],
 task:['初めの水だけの状態に対する現在の水位の増加を求めよう。',2,'水中の氷による排水と、融けて加わった水の体積の和を底面積で割ります。'],
 run({type,m,f}){
   const rest=m*(1-f/100),water=m-rest,sub=type?0:rest,H=(water+sub)/100;
   return {v:[['残った氷',rest,'g'],['排水体積',sub,'cm³'],['水だけからの上昇',H,'cm'],['初めの氷がある状態との差',H-(type?0:m/100),'cm']],
    status:type?'容器の外から水が加わるので、水位は上昇します。':'氷による排水体積の減少を、融けてできた水がちょうど補います。',
    draw(d){
      for(let i=0;i<2;i++){
        const x=55+426*i,r=i?rest:m,h=i?H:type?0:m/100,Y=409-(8+h)*23;
        d.text(i?'現在':'融ける前',x+170,39);
        d.rect(x, Y,301,409-Y,'#19517a',null,0,0);d.path([[x,110],[x,409],[x+301,409],[x+301,110]],wire,4);
        d.line(x,Y,x+301,Y,cyan,3);
        if(type){d.line(x+12,108,x+116,108,steel,6);d.line(x+116,108,x+145,134,steel,4);
          if(r>0)d.rect(x+20,108-r*.18,80,r*.18,'#ccf2ff',blue);
          if(i&&f>0&&f<100)d.ball(x+146,145,6,cyan)
        }else if(r>0){
          const h=r*.41;d.rect(x+89,Y-h*.08,123,h,'#9fd9edcc',wire,2,4);d.line(x+90,Y,x+212,Y,cyan,2)
        }
        if(d.trace)d.dash(x-13,409-184,x+316,409-184,gold);
        d.ruler(x+333,409,x+333,133,12,.5,'cm',0,muted,4,1);
        d.text(fmt(8+h)+' cm',x+150,450,green,22)
      }
    }}
 }
});
lab('M25','一方を振ると、どんなときに振動がよく移る？',[
 r('l','青の長さ',.5,1.5,.05,1,'m'),r('L','橙の長さ',.5,1.5,.05,1,'m'),r('k','結合の強さ',.1,1.2,.1,.5,'s⁻²')
],{
 len:40,continuous:true,pace:2.5,start:12,trace:true,axes:['時刻','橙のエネルギー割合'],
 presets:[['同じ長さ',{l:1,L:1}],['長さが違う',{l:1,L:.7}],['結合を弱める',{l:1,L:1,k:.2}]],
 formula:'x₁″ = −(g/ℓ₁)x₁ − κ(x₁ − x₂)　　x₂″ = −(g/ℓ₂)x₂ − κ(x₂ − x₁)',
 note:'同じ質量の2つの小振幅振り子を、共通の支えによる弱い結合をばねで表して近似します。水平方向の変位を見やすく拡大しています。割合には結合ばねのエネルギーを別に計上します。',
 quiz:['同じ強さで弱く結合すると、振動をより多く移せるのは？','長さが同じとき','長さが大きく違うとき','固有振動数が近いとエネルギーが効率よく移ります。'],
 task:['結合を外したときの青の固有周期を求めよう。',3,'青の長さだけを使い、2π√(ℓ/g) を計算します。'],
 run({l,L,k},t){
   const a=g/l,b=g/L,D=hypot((a-b)/2,k),m=(a+b)/2+k,A=sqrt(m+D),B=sqrt(m-D),h=(a-b)/(2*D),r=k/D;
   const val=(u,v)=>[((1+h)*u+(1-h)*v)/2,r*(v-u)/2];
   const pos=q=>val(cos(A*q),cos(B*q)),[x,y]=pos(t),[u,v]=val(-A*sin(A*t),-B*sin(B*t)),E=a+k;
   const P=100*(u*u+a*x*x)/E,Q=100*(v*v+b*y*y)/E;
   return {v:[['青のエネルギー割合',P,'%'],['橙のエネルギー割合',Q,'%'],['結合部分',100-P-Q,'%'],['青の固有周期',tau/sqrt(a),'s',3]],
    status:abs(l-L)<.06?'固有周期が近いと、振幅が交互に大きくなります。':'長さの差が大きいほど、橙の振り子に渡るエネルギーは少なくなります。',
    draw(d){
      d.line(46,59,407,59,wire,4);d.spring(124+67*x*62/(201*l),121,328+67*y*62/(201*L),121,green,10,7);
      for(const [X,z,len,col] of [[124,x,l,blue],[328,y,L,hot]]){
        d.line(X,59,X+67*z,59+201*len,wire,3);d.ball(X+67*z,59+201*len,16,col);d.circle(X,59,6,gold);
        if(d.trace)d.dash(X,75,X,59+201*len,steel)
      }
      d.bar(56,408,329,13,P/100,'青',blue,fmt(P,1)+' %');d.bar(56,463,329,13,Q/100,'橙',hot,fmt(Q,1)+' %');
      for(let i=0;i<2;i++){
        const from=max(0,t-40),col=i?hot:blue,z=d.chart(493,75+i*207,358,136,from,from+40,-1.1,1.1,i?'時刻 (s)':'',i?'橙の変位（相対値）':'青の変位（相対値）',{col,ny:2,xt:!!i});
        const f=q=>pos(q)[i];if(d.trace)d.fade(.37,()=>z.plot(f,col,2,from,from+40,500));
        z.plot(f,col,2.8,from,t,500);z.mark(t,f(t))
      }
    }}
 }
});

lab('M26','滑っていた球は、いつ純粋な転がりに変わる？',[
 r('v','初速度',1,6,.2,4,'m/s'),r('mu','動摩擦係数',.05,.6,.05,.25),r('R','球の半径',5,20,1,12,'cm')
],{
 len:s=>1.7*2*s.v/(7*s.mu*g),pace:s=>.18*2*s.v/(7*s.mu*g),start:.31,trace:true,vec:true,
 presets:[['滑らかな床',{mu:.05}],['粗い床',{mu:.45}],['転がり始め',{},s=>2*s.v/(7*s.mu*g)]],
 formula:'v = v₀ − μgt　　Rω = 5μgt/2　　転がり開始 t = 2v₀/(7μg)',
 note:'初めに回転していない一様な中実球で、慣性モーメントは 2mR²/5 です。転がり抵抗は無視します。球を追う視点で、矢印は床を基準にした速度です。',
 quiz:['純粋な転がりに移った瞬間、床に接する球上の点の速度は？','ゼロ','重心の速度と同じ','重心の並進と回転の速度が打ち消し合います。'],
 task:['滑りがなくなるまでの時間を求めよう。',3,'v と Rω が等しくなる式を解きます。'],
 run({v,mu,R},t){
   const a=mu*g,T=2*v/(7*a),z=min(t,T),V=q=>v-a*min(q,T),W=q=>2.5*a*min(q,T),x=v*z-a*z*z/2+V(t)*(t-z),ang=(1.25*a*z*z+W(t)*(t-z))/(R*.01);
   return {v:[['重心速度',V(t),'m/s'],['角速度',W(t)*100/R,'rad/s'],['接触点の速度',V(t)-W(t),'m/s'],['転がり開始',T,'s',3]],
    status:t<T?'床と接する点は右へ滑り、摩擦力は左向きです。重心が減速しながら回転が速くなります。':'v = Rω です。接触点が床に対して一瞬静止します。',
    draw(d){
      const r=68+R*3,X=212,Y=345-r;d.line(24,345,430,345,wire,3);
      for(let i=0;i<17;i++){const x0=43+23*i-(x*r/(R*.01))%23;d.line(x0,350,x0-8,362,steel,2)}
      d.circle(X,Y,r,'#244966',blue,3);
      for(let i=0;i<6;i++)d.line(X,Y,X+r*cos(ang+i*PI/3),Y+r*sin(ang+i*PI/3),i?steel:gold,i?2:5);
      d.ball(X+r*cos(ang),Y+r*sin(ang),9,gold);
      const k=160/v;d.vec(X,Y,X+k*V(t),Y,blue,5);d.vec(X,323,X-k*W(t),323,hot,5);
      d.vec(X,345,X+k*(V(t)-W(t)),345,green,5);d.circle(X,345,7,green);
      d.text('重心速度',126,52,blue);d.text('回転の寄与',311,52,hot);d.text('接触点の速度',218,410,green);
      const q=d.chart(521,91,321,282,0,1.7*T,0,v,'時刻 (s)','速さ (m/s)');
      for(const [fn,col] of [[V,blue],[W,hot],[a=>V(a)-W(a),green]]){q.plot(fn,col);q.point(t,fn(t),col)}
      if(d.trace)d.dash(q.X(T),91,q.X(T),373,wire);d.text('v と Rω の交点',672,447,muted,18)
    }}
 }
});
lab('M27','右上に引いたのに、左に転がるのはなぜ？',[
 c('p','糸の出る側','内軸の下側|内軸の上側'),r('a','引く角度',0,90,1,65,'°'),r('r','内軸の半径',1,7,.5,5,'cm'),r('F','引く力',1,5,.5,3,'N')
],{
 len:.8,start:.47,pace:.28,vec:true,trace:true,
 presets:[['浅い角度',{p:0,a:20}],['急な角度',{p:0,a:78}],['上から引く',{p:1,a:70}],['境目',{p:0,r:4,a:60},0]],
 formula:'右回りのモーメント τ = F (R cosθ ± r)　　a = τR / (I + mR²)',
 note:'外半径 R = 8 cm、質量1 kg、I = mR²/2 と仮定します。糸は内軸に接し、下側は −r、上側は +r です。静止摩擦が十分で滑らない場合の転がりを扱います。並進の図は縮尺を調整しています。',
 quiz:['下から出た糸の作用線が接地点を通るとき、静止した糸巻きは？','転がり始めない','必ず引く方向に転がる','接地点のまわりのモーメントがゼロです。'],
 task:['接地点まわりの力のモーメントを右回りを正として求めよう。',1,'R と r を m に直し、力の作用線と接地点の距離を符号付きで使います。'],
 run({p,a,r,F},t){
   const th=a*rad,Z=p?-1:1,m=.08*cos(th)-Z*.01*r,Q=F*m,A=Q/(1.5*.08),x=A*t*t/2,C=369+100*x,R=115,X=C+Z*sin(th)*r*R/8,Y=284+Z*cos(th)*r*R/8;
   return {v:[['符号付きの腕',100*m,'cm'],['モーメント',Q,'N·m',4],['右向き加速度',A,'m/s²'],['変位',x,'m']],
    status:abs(m)<1e-7?'作用線が接地点を通ります。静止状態から回り始めません。':m>0?'接地点のまわりに右回りのモーメントがあり、右へ転がります。':'作用線が接地点の反対側を通り、左へ転がります。',
    draw(d){
      d.floor(26,399,849);wheel(d,C,284,R,x/.08,blue);d.circle(C,284,R*r/8,'#244462',gold,3);
      d.line(C,284,C+R*r/8*cos(x/.08),284+R*r/8*sin(x/.08),gold,4);
      const at=L=>[X+L*cos(th),Y-L*sin(th)],ell=min(281,(858-X)/(cos(th)||.01),(Y-34)/(sin(th)||.01));
      if(d.trace){
        d.clip(15,10,870,455,()=>d.dash(...at(-600),...at(700),muted));
        d.line(C,399,...at((C-X)*cos(th)-(399-Y)*sin(th)),hot,3)
      }
      d.arrow(X,Y,...at(ell),gold,4);d.circle(X,Y,6,wire);
      d.circle(C,399,8,hot);d.text('接地点',C,440,hot);
      d.vec(C,135,C+clamp(A*68,-147,147),135,green,5);
      d.text('加速度',104,128,green);d.text('糸を引く力',118,52,gold);
      d.text(abs(m)<1e-7?'境目':m>0?'右へ':'左へ',782,89,ink,28);
      d.text(p?'常に右回り':'境目 '+fmt(acos(r/8)/rad,1)+'°',778,137,muted,18)
    }}
 }
});
lab('M28','自転を速めると、こまの軸はどう動く？',[
 r('f','自転の振動数',10,50,1,22,'Hz'),r('l','支点から重心まで',2,8,.5,5,'cm'),r('a','鉛直からの傾き',15,63,1,37,'°'),c('dir','自転の向き','正|逆')
],{
 len:24,continuous:true,start:2,pace:1,trace:true,vec:true,
 presets:[['遅い自転',{f:10}],['速い自転',{f:46}],['自転を逆に',{dir:1}]],
 formula:'L ≈ Iω　　τ = mgℓ sinθ　　Ω ≈ mgℓ/(Iω)',
 note:'質量0.20 kg、軸まわりの慣性モーメント0.0010 kg·m²。高速自転し、傾きが一定の定常歳差近似です。章動と摩擦を無視します。円盤上の自転の目印だけを1/80の速さで示します。',
 quiz:['自転の速さを2倍にすると、定常歳差の角速度は？','およそ半分','およそ2倍','同じ重力のモーメントに対して、角運動量が大きいほど向きが変わりにくくなります。'],
 task:['歳差の角速度の大きさを求めよう。質量0.20 kg、慣性モーメント0.0010 kg·m² とする。',2,'自転の角速度を2πf とし、mgℓ を角運動量の大きさで割ります。'],
 run({f,l,a,dir},t){
   const sign=dir?-1:1,L=.001*tau*f,O=.2*g*l*.01/L,th=a*rad,b=sign*t*O;
   const n=[sin(th)*cos(b),cos(th),-sin(th)*sin(b)],p=[cos(th)*cos(b),-sin(th),-cos(th)*sin(b)],q=V.cross(n,p);
   const center=V.mul(n,.58+.09*l),point=u=>V.add(center,V.add(V.mul(p,.55*cos(u)),V.mul(q,.55*sin(u))));
   return {v:[['角運動量',L,'kg·m²/s',4],['重力のモーメント',.2*g*.01*l*sin(th),'N·m',4],['歳差の角速度',O,'rad/s',4],['歳差周期',tau/O,'s']],
    status:'軸の向きはゆっくり変化します。自転の目印のみ1/80の速さです。視点を上にすると歳差が見やすくなります。',
    draw(d){
      const origin=[0,0,0],v0=d.view(),H=.58+.09*l,tilt=sin(th),up=cos(th);
      const ring=(h,r)=>v0.ring([0,h,0],r,1,40);
      const v=d.framed(48,63,496,383,[
        ...ring(0,.99),...ring(1.55*up,1.55*tilt),...ring(H*up-.83,H*tilt),
        ...ring(H*up+.55*tilt,H*tilt+.55),...ring(H*up-.55*tilt,H*tilt+.55),
        ...ring((H+.83)*up,(H+.83)*tilt),...ring(H*up,tilt*hypot(H,.9)),[0,1.98,0]
      ],175);
      v.path(v.ring(origin,.98),steel,2);v.line(origin,[0,1.8,0],muted);
      if(d.trace){v.path(v.ring([0,1.55*cos(th),0],1.55*sin(th)),green,2);if(abs(v.W[1])<.96)v.label('鉛直',[0,1.97,0],muted)}
      v.line(origin,V.mul(n,1.57),wire,6);v.poly(seq(64,i=>point(tau*i/64)),'#215677e0',blue,4);
      v.line(center,point(sign*t*f*tau/80),gold,5);d.ball(...v.p(center),10,gold);
      if(d.vectors){
        v.arrow(center,V.add(center,[0,-.82,0]),hot,4);
        v.arrow(center,V.add(center,V.mul(n,sign*(.35+L*1.5))),green,4);
        v.arrow(center,V.add(center,V.mul(V.cross(n,[0,-1,0]),.9)),lilac,4)
      }
      d.ball(...v.p(origin),8,wire);
      d.text('重力',675,86,hot);d.text('角運動量',770,86,green);d.text('重力のモーメント',735,127,lilac);
      d.circle(726,295,98,null,steel,2);d.arrow(726,295,726+96*cos(b),295-96*sin(b),gold,4);d.text('上から見た軸の向き',726,441)
    }}
 }
});

function transfer({r,H,second}){
 const mu=398600,R=r+H,a=r+H/2,e=H/(2*a),T=PI*sqrt(a**3/mu),P=tau*sqrt(R**3/mu),vc=sqrt(mu/r),va=sqrt(mu*(2/R-1/a)),v1=sqrt(mu*(2/r-1/a)),v2=sqrt(mu/R);
 const state=t=>{
   if(t<0)return [r*cos(t*vc/r),r*sin(t*vc/r),vc];
   if(second&&t>=T){const f=PI+tau*(t-T)/P;return [R*cos(f),R*sin(f),v2]}
   const M=t*PI/T;let E=M;for(let i=0;i<7;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));
   const x=a*(cos(E)-e),y=a*sqrt(1-e*e)*sin(E);
   return [x,y,sqrt(mu*(2/hypot(x,y)-1/a))]
 };
 return {R,T,P,state,vc,va,v1,v2}
}
lab('M29','円軌道から高い円軌道へ、なぜ2回加速する？',[
 r('r','初めの軌道半径',6700,9600,100,7000,'km'),r('H','半径の増加量',1000,18000,500,8500,'km'),c('second','遠地点での操作','加速しない|もう一度加速',1)
],{
 len:s=>{const z=transfer(s);return z.T+600+(s.second?.85*z.P:z.T)},start:2450,pace:900,precision:0,trace:true,vec:true,
 presets:[['1回目の直後',{},600],['遠地点の直前',{},s=>599+transfer(s).T],['2回目の直後',{second:1},s=>600+transfer(s).T],['加速を1回に',{second:0}]],
 formula:'v² = μ(2/r − 1/a)　　v円 = √(μ/r)　　遷移軌道の長半径 a = (r₁ + r₂)/2',
 note:'地球中心を原点、重力定数と地球質量の積 μ = 398600 km³/s² とします。軌道面内で進行方向に瞬間的に加速し、時刻600秒を1回目とします。位置はケプラー方程式から求めます。通常再生の1秒は900秒です。',
 quiz:['1回目の加速だけで遠地点に達したとき、そこでの速さは高い円軌道の速さより？','小さい','大きい','円軌道の速さまで増すと、近地点も上がり、円軌道になります。'],
 task:['初めの円軌道上での速さを求めよう。μ = 398600 km³/s²。',3,'地球中心からの距離を r として √(μ/r) を使います。'],
 run(s,t){
   const {R,T,P,state,vc,va,v1,v2}=transfer(s),u=t-600,[x,y,v]=state(u),k=201/R,p=(x,y)=>[245+k*x,245-k*y];
   return {v:[['現在の速さ',v,'km/s',3],['1回目の加速量',v1-vc,'km/s',3],['2回目に必要な加速量',v2-va,'km/s',3],['初めの円軌道速度',vc,'km/s',3]],
    extra:[['地球からの距離',hypot(x,y),'km']],
    status:u<0?'初めは円軌道です。進行方向に短く加速します。':u<T?'1回目の加速後、楕円軌道を進みます。地球から離れるほど遅くなります。':s.second?'遠地点で2回目の加速を行い、高い円軌道に移りました。':'遠地点で加速しなかったので、再び地球へ近づきます。',
    draw(d){
      d.ball(245,245,6370*k,blue);d.text('地球',245,245,dark,18);
      if(d.trace){d.circle(245,245,s.r*k,null,muted);d.circle(245,245,R*k,null,green);
        d.dashed(()=>d.ellipse(245-s.H*k/2,245,(s.r+R)/2*k,sqrt(s.r*R)*k,null,gold,2))}
      d.path(seq(185,i=>p(...state(-600+t*i/184))),gold,3);
      const [X,Y]=p(x,y),[x2,y2]=state(u+.2),a=atan2(y2-y,x2-x);
      d.vec(X,Y,X+8*v*cos(a),Y-8*v*sin(a),hot,4);d.ball(X,Y,9,wire);
      d.text('加速 ①',245+s.r*k,282,gold,17);d.text('遠地点',69,208,green,16);
      const end=600+T+(s.second?.85*P:T),z=d.chart(544,108,300,255,0,end/3600,0,11,'時刻 (h)','速さ (km/s)');
      z.plot(x=>state(x*3600-600)[2],hot,3,0,t/3600,170);z.mark(t/3600,v);
      d.dash(z.X((600+T)/3600),108,z.X((600+T)/3600),363,green);d.text('遠地点に達する時刻',690,54,green,18);
      d.text('黄は移動の跡、緑は目標軌道',687,454,muted,18)
    }}
 }
});
function contact({m,a,k,x,fixed}){
 const G=g*sin(a*rad),w=sqrt(k/m),e=m*G/k,A=x*.01-e,release=!fixed&&A>e;
 const leave=release?acos(-e/A)/w:0,V=release?A*w*sin(leave*w):0,reentry=leave+2*V/G;
 const pos=q=>{
   const free=release&&q>leave&&q<reentry;
   const z=q-leave,Q=release&&q>=reentry?q-reentry-leave:q;
   const p=free?V*z-G*z*z/2:-e-A*cos(w*Q),v=free?V-G*z:A*w*sin(w*Q);
   return {p,v,F:free?0:-k*p,free}
 };
 return {pos,release,leave,V,w,G,e,A,end:release?leave+reentry:tau/w}
}
lab('M30','斜面上で、ばねから物体が離れる瞬間は？',[
 c('fixed','取り付け方','乗せるだけ|固定する'),mass('m','質量',1,.5,2,.1),r('k','ばね定数',30,100,5,55,'N/m'),r('x','初めの圧縮量',10,40,1,27,'cm'),r('a','斜面の角度',20,44,1,30,'°')
],{
 len:s=>contact(s).end,start:.46,pace:.32,trace:true,vec:true,
 presets:[['離れる場合',{fixed:0,m:1,k:55,x:27}],['同じ条件で固定',{fixed:1,m:1,k:55,x:27}],['自然長に届かない',{m:1,k:55,x:13,fixed:0}]],
 formula:'斜面上向きが正。接触中 ma = −kx − mg sinθ　　離れた後 a = −g sinθ　　離れる条件 x初 > 2mg sinθ/k',
 note:'位置の原点はばねの自然長です。初期圧縮量は正の大きさで指定します。滑らかな斜面を考え、離脱した場合は斜面に沿う等加速度運動と再接触後の運動をつなぎます。',
 quiz:['物体を固定していない場合、自然長を越えて上る間のばねの力は？','ゼロ','斜面下向き','接触が失われると、ばねは物体を引き戻せません。'],
 task:['ばねの自然長から、静止してつり合う位置までの圧縮量を求めよう。',3,'斜面に平行な重力の成分をばね定数で割ります。'],
 run(s,t){
   const z=contact(s),{p,v,F,free}=z.pos(t);
   const lo=min(-s.x*.01,-z.e-abs(z.A)),hi=max(0,z.release?z.V**2/(2*z.G):-z.e+abs(z.A)),scale=266/(hi-lo),zero=162-scale*lo,X=zero+scale*p;
   return {v:[['自然長からの位置',p*100,'cm'],['速度',v,'m/s'],['ばねの力',F,'N'],['つり合いの圧縮量',100*z.e,'cm']],
    status:free?'物体とばねの間に隙間があります。斜面に沿う加速度は重力の成分だけで決まります。':F<0?'固定されたばねが伸び、物体を下向きに引いています。':'ばねが物体を押しています。自然長に届いても、速さがゼロなら離れません。',
    draw(d){
      d.local(38,405,-s.a*rad,()=>{
        d.floor(0,0,492);d.line(30,-70,30,0,wire,6);d.spring(30,-27,free?zero:X,-27,gold,12,11);
        if(d.trace)d.dash(zero,-105,zero,31,green);block(d,X,-54,60,53,blue);
        d.vec(X+24,-69,X+24+clamp(F*5,-85,85),-69,hot,4);
        d.vec(X+25,-26,X+25-65*sin(s.a*rad),-26+65*cos(s.a*rad),blue,3)
      });
      if(d.trace)d.text('緑の破線は自然長',173,42,green,18);if(d.vectors)d.text('青は重力',153,78,blue,17);d.text(free?'離れている':'接触中',245,441,free?gold:ink);
      const q=d.chart(568,98,282,273,0,z.end,min(-1,s.fixed?-s.k*hi:0),max(3,-lo*s.k*1.1),'時刻 (s)','ばねの力 (N)',{ny:3});
      if(d.trace)d.fade(.43,()=>q.plot(a=>z.pos(a).F,hot));q.plot(a=>z.pos(a).F,hot,3,0,t);q.mark(t,F);
      d.text('正は押す力、負は引く力',704,447,hot,17)
    }}
 }
});

})();
