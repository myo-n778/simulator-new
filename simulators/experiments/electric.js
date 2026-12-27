/* 電磁気　静電場・コンデンサー・電流と磁場・交流 */
(() => {
'use strict';
const {lab,r,c,action,seq,fmt,solve,random,clamp,mix,V,ink,muted,grid,base,blue,hot,gold,green,pink,lilac,cyan,wire,dark,steel,
  sin,cos,tan,asin,acos,atan2,sqrt,hypot,abs,min,max,exp,log,floor,round,pow,PI,tau,rad,g}=Lab;

const eps=8.8541878e-12,ke=8.9875517923,charge=1.602176634e-19,em=1.75882001e11;
const volts=r('U','電池の電圧',1,12,.5,6,'V');
function res(d,x,y,w=90,label='',col=gold,vertical=false){
  d.local(x,y,vertical?PI/2:0,()=>{
    d.line(-w/2-11,0,-w/2,0,wire,3);d.line(w/2,0,w/2+11,0,wire,3);d.rect(-w/2,-13,w,26,base,col,2.7,3)
  });
  if(label)d.text(label,vertical?x+29:x,vertical?y:y-32,col,18,vertical?'left':'center')
}
function cell(d,x,y,positive=true,txt='',col=wire){
  const s=positive?1:-1;d.rect(x-12,y-10,24,20,base,null,0,0);
  d.line(x-26,y-9*s,x+26,y-9*s,col,3);d.line(x-14,y+9*s,x+14,y+9*s,col,6);
  d.text('+',x+36,y-14*s,hot,18);d.text('−',x+36,y+14*s,blue,18);
  if(txt)d.text(txt,x-35,y,ink,18,'right')
}
function cap(d,x,y,w,q,label=''){
 d.rect(x-w/2,y-13,w,26,base,null,0,0);
 for(let j of [-1,1]){
   const v=-j*q,col=abs(v)<1e-7?wire:v>0?hot:blue;
   d.line(x-w/2,y+13*j,x+w/2,y+13*j,col,6);
   const n=round(clamp(abs(q))*6);
   for(let i=0;i<n;i++)d.text(v>0?'+':'−',x+((i+.5)/n-.5)*w*.85,y+28*j,col,16);
 }
 if(label)d.text(label,x,y+59,ink,17)
}
function mark(d,x,y,q,col=null,r=11){
 const c=col||(q>0?hot:q<0?blue:muted);
 d.circle(x,y,r,c);if(q)d.text(q>0?'+':'−',x,y-.4,dark,r*1.6,'center',r*1.65,800)
}
function particles(d,x,y,X,Y,t,I,col=gold,n=7){
 if(abs(I)<1e-7)return;
 for(let i=0;i<n;i++){const f=((t*I%1+2+i/n)%1);d.circle(mix(x,X,f),mix(y,Y,f),4.5,col)}
}
function meter(d,x,y,key,col=green,r=23){
 d.circle(x,y,r,dark,col,3);d.text(key,x,y,col,r*1.02)
}
function bulb(d,x,y,r=28,L=.7){
 if(L>.001)d.fade(clamp(L)*.5,()=>d.circle(x,y,r*1.32,gold));
 d.circle(x,y,r,dark,gold,2.5);d.fade(clamp(L),()=>d.circle(x,y,r-2,gold));
 for(let i of [-1,1])d.line(x-.64*r,y+.64*r*i,x+.64*r,y-.64*r*i,L>.5?dark:ink,2.6)
}
function winding(d,x,y,w,n,col=gold){
 for(let i=0;i<n;i++)d.ellipse(x+w*(i+.5)/n,y,w*.8/n,33,null,col,3.3)
}
function switchAt(d,x,y,on,col=wire){
 d.line(x-24,y,x+24,on?y:y-22,col,3);d.circle(x-24,y,5,dark,col);d.circle(x+24,y,5,dark,col)
}
function electrode(i,j,mode){
  const plate=mode===0;
  if(plate||mode===2){if(i>=8&&i<=10&&j>=6&&j<=54)return 1}
  else if(hypot(i-9,j-30)<3.5)return 1;
  if(plate){if(i>=80&&i<=82&&j>=6&&j<=54)return -1}
  else if(hypot(i-81,j-30)<3.5)return -1;return 0
}
// Insulating edges, fixed electrode potentials. Red-black SOR on a homogeneous sheet.
const sheets=new Map();
function paper(mode){
 if(sheets.has(mode))return sheets.get(mode);
 const W=91,H=61,A=new Float64Array(W*H),pin=new Int8Array(W*H);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const k=j*W+i;pin[k]=electrode(i,j,mode);A[k]=pin[k]?(pin[k]+1)/2:clamp((81-i)/72)
 }
 for(let n=0;n<900;n++){
   let err=0;
   for(let pass=0;pass<2;pass++)for(let j=0;j<H;j++)for(let i=(j+pass)%2;i<W;i+=2){
     const k=j*W+i;if(pin[k])continue;
     const sum=(i?A[k-1]:0)+(i<W-1?A[k+1]:0)+(j?A[k-W]:0)+(j<H-1?A[k+W]:0);
     const dif=sum/(4-Number(!i||i===W-1)-Number(!j||j===H-1))-A[k];
     A[k]+=1.83*dif;err=max(err,abs(dif))
   }
   if(err<2e-7)break
 }
 const F=(x,y)=>{
   const i=clamp(x,0,90),j=clamp(y,0,60),l=min(89,floor(i)),m=min(59,floor(j)),k=l+W*m;
   return mix(mix(A[k],A[k+1],i-l),mix(A[k+W],A[k+W+1],i-l),j-m)
 };
 const lines=[];
 for(let j=0;j<60;j++)for(let i=0;i<90;i++){
   const P=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],h=P.map(([x,y])=>F(x,y));
   for(let q=.1;q<.999;q+=.1){
     const pairs=[];
     for(let k=0;k<4;k++){
       const l=(k+1)%4;if((h[k]>=q)===(h[l]>=q))continue;
       pairs.push(P[k].map((x,b)=>mix(x,P[l][b],(q-h[k])/(h[l]-h[k]))))
     }
     if(pairs.length===2)lines.push([...pairs,q])
   }
 }
 const result={F,lines};sheets.set(mode,result);return result
}
lab('E01','探針で同じ電位をたどると、どんな線が描ける？',[
 c('p','電極の形','平行板|点と点|板と点'),volts,r('x','探針の横位置',0,15,.1,6,'cm'),r('y','探針の縦位置',0,10,.1,4,'cm'),r('target','狙う電位',0,12,.1,3,'V'),
 action('いまの点を打つ',(s,u)=>{u.data.marks.push([s.x,s.y]);u.data.marks=u.data.marks.slice(-160)}),
 action('打点を戻す',(s,u)=>u.data.marks.pop())
],{
 vec:true,trace:true,axes:['探針の横位置','電位'],hint:'導電紙を押して探針を動かす',
 init:(s,u)=>u.data.marks=[],
 adjust(s,k,u,old){s.target=min(s.target,s.U);if(old&&(s.p!==old.p||s.U!==old.U))u.data.marks=[]},
 presets:[['平行板の中央',{p:0,x:7.5,y:5}],['点電極の近く',{p:1,x:2.6,y:5}],['曲がる等電位線',{p:2,x:7.5,y:2}]],
 formula:'E = −grad V　　電場の大きさ ≈ |ΔV|/Δs',
 note:'縦10 cm、横15 cmの一様な導電紙です。電極は指定電位に固定し、外周は絶縁としてラプラス方程式を91×61点で数値的に解きます。補助線は電池電圧の1/10刻み。電極または電圧を変えると打点をリセットします。',
 quiz:['同じ電位差の等電位線が密に並ぶ場所で、電場は？','強い','弱い','短い距離で同じだけ電位が下がるので傾きが大きくなります。'],
 task:['左の電極と探針の間の電位差を、左の方を正として求めよう。',3,'電池電圧から探針の電位を引きます。'],
 run({p,U,x,y,target},t,u){
   const {F,lines}=paper(p),a=6*x,b=60-6*y,V=U*F(a,b),X=-300*U*(F(a+1,b)-F(a-1,b)),Y=-300*U*(F(a,b+1)-F(a,b-1)),E=hypot(X,Y),pos=(i,j)=>[46+i*6,61+j*6];
   return {v:[['電位',V,'V',3],['目標との差',V-target,'V',3],['電場の強さ',E,'V/m'],['左の電極との差',U-V,'V',3]],
    status:abs(V-target)<.08?'狙う電位に近づきました。点を打って、別の高さでも探しましょう。':'白い探針で電位を読み、同じ値を探します。補助線を消すと自分の打点だけで考えられます。',
    draw(d,u){
      d.rect(46,61,540,360,'#102a3c',steel);for(let i=0;i<=90;i+=6)d.line(...pos(i,0),...pos(i,60),grid,1);for(let j=0;j<=60;j+=6)d.line(...pos(0,j),...pos(90,j),grid,1);
      if(d.trace)for(const [p1,p2,q] of lines)d.line(...pos(...p1),...pos(...p2),abs(U*q-target)<.08?gold:'#71ccb4',2);
      for(let j=0;j<2;j++){
        const col=j?blue:hot;
        if(p===0||(p===2&&!j))d.rect(92+432*j,96,16,290,col);else d.circle(100+432*j,241,20,col);
        d.text(j?'0 V':U+' V',100+432*j,35,col)
      }
      for(const [x,y] of u.data.marks)d.circle(...pos(6*x,60-6*y),5,gold,dark);
      const [i,j]=pos(a,b);d.circle(i,j,9,dark,wire,3);d.circle(i,j,3,wire);
      const k=75/(E+40);d.vec(i,j,i+k*X,j+k*Y,hot,4);
      d.zone(40,54,550,374,(i,j)=>u.set({x:(i-46)/36,y:10-(j-61)/36}));
      d.gauge(743,208,110,V/U,'電位','V',gold,0,U);d.text('電場の向き',740,302,hot);
      d.text('打点 '+u.data.marks.length+' 個',740,364,gold);
      d.text('横 15 cm　縦 10 cm',317,456,muted,17)
    }}
 }
});
function transferState(s,t,u){
 const {A,B,U,R}=s,phase=s.p,T=R*A*B/(A+B);
 const initial=u.data.U??(phase===1?0:U),other=u.data.other||0;
 const common=(A*initial+B*other)/(A+B),step=exp(-t/T),charge=exp(-t/(A*R));
 const a=phase===0?0:phase===1?U+(initial-U)*charge:phase===3?common+(initial-common)*step:initial;
 const b=phase===0?0:phase===3?common+(other-common)*step:other;
 const I=phase===3?(a-b)/R:phase===1?(U-a)/R:0,E=(A*a*a+B*b*b)/2;
 const E0=(A*initial*initial+B*other*other)/2;
 // Joule heat of this switch interval only. The charging battery also does external work.
 const H=phase===1?A*(U-initial)**2*(1-charge**2)/2:phase===3?max(0,E0-E):0;
 return {a,b,I,E,T,final:(A*a+B*b)/(A+B),initial,other,H}
}
lab('E02','電池を外し、2つのコンデンサーをつなぐと？',[
 c('p','スイッチの順序','① 放電して準備|② Aを充電|③ 電池を外す|④ AとBをつなぐ',3),
 r('A','電気容量 A',1,12,1,4,'µF'),r('B','電気容量 B',1,15,1,8,'µF'),volts,r('R','抵抗',.5,5,.5,2,'kΩ')
],{
 len:s=>s.p===1?8*s.A*s.R:8*s.R*s.A*s.B/(s.A+s.B),timeUnit:'ms',pace:s=>s.p===1?s.A*s.R*.95:s.R*s.A*s.B/(s.A+s.B)*.95,start:5.5,trace:true,
 init:(s,u)=>{u.data.U=s.p===3||s.p===2?s.U:0;u.data.other=0},
 adjust(s,key,u,old){
   if(!old)return;
   if(old.p!==s.p&&key==='p'){
     const prev=transferState(old,u.t,u);
     if(s.p===3&&old.p===1)u.toast('電池を外してから切り替えました。');
     u.data.U=s.p===0?0:prev.a;
     u.data.other=s.p===0?0:prev.b;
   }else if(s.U!==old.U||s.p!==old.p||s.A!==old.A||s.B!==old.B){
     u.data.U=s.p===3||s.p===2?s.U:0;u.data.other=0
   }
 },
 onControl(s,key,u){if(key==='p')u.at(0,s.p===1||s.p===3)},
 idle:s=>s.p===0||s.p===2,
 presets:[['満充電から接続',(s,u)=>{u.data.U=s.U;u.data.other=0;u.set({p:3,A:4,B:8},0,true)}],['等容量で接続',(s,u)=>{u.data.U=s.U;u.data.other=0;u.set({p:3,A:6,B:6},0,true)}],['平衡まで進む',(s,u)=>{if(s.p===3||s.p===1)u.at(u.duration);else u.toast('充電か接続を選んでください。')}]],
 formula:'接続中 C₁V₁ + C₂V₂ = 一定　　V終 = (C₁V₁初 + C₂V₂初)/(C₁+C₂)　　τ = RC₁C₂/(C₁+C₂)',
 note:'①で両方を放電します。②でAだけを充電し、③で両方の電圧を保ちます。④では電荷を分け合います。発熱は今回の切り替えからの積算値です。充電側と接続側の抵抗は同じ値です。容量や電池電圧の変更は新しい実験として扱い、寄生容量は無視します。',
 quiz:['同じ容量で片方だけ満充電。電池を外して並列にすると静電エネルギーの合計は？','初めの半分','変わらない','電圧が半分、全容量が2倍になるので、残りの半分は抵抗で熱になります。'],
 task:['いまの2つのコンデンサーの上側極板の電荷の合計を求めよう。',2,'それぞれの容量に端子電圧を掛けて加えます。µF と V の積は µC です。'],
 run(s,t,u){
   const {a,b,I,E,T,H,initial,other,final}=transferState(s,t,u),{A,B,p,U}=s,ql=A*a+B*b;
   return {v:[['Aの電圧',a,'V',3],['Bの電圧',b,'V',3],['電荷の合計',ql,'µC',3],['抵抗の発熱',H,'µJ',3]],extra:[['電流',I,'mA',4],['静電エネルギー',E,'µJ'],['接続後の最終電圧',final,'V']],
    status:['まずAを充電しましょう。Bは未充電です。','電池からAへ電荷が移ります。途中で電池を外しても、そのときの電圧が残ります。','両方のスイッチが開いています。AとBの電圧はそれぞれ保たれます。',initial+other<1e-7?'電荷がありません。先にAを充電してください。':'上側の電荷の和は一定です。静電エネルギー '+fmt(E)+' µJ と発熱 '+fmt(H)+' µJ を合わせると初めの値です。'][p],
    draw(d){
      const x=228,y=191,w=91;d.path([[80,95],[80,312],[458,312],[458,95],[382,95]],wire,3);
      d.line(80,95,120,95,wire,3);switchAt(d,144,95,p===1);
      d.line(168,95,204,95,wire,3);d.line(204,95,204,312,wire,3);d.line(204,95,224,95,wire,3);
      d.line(224,95,312,95,wire,3);d.line(312,95,334,95,wire,3);switchAt(d,358,95,p===3);cell(d,80,200,true);
      res(d,269,95,58,s.R+' kΩ');res(d,80,140,42,'',gold,true);d.text('R',38,144,gold,16)
      cap(d,204,y,w,a/U);cap(d,458,y,w,b/U);d.text('A',161,257,blue);d.text('B',415,257,green);
      if(p===3)particles(d,215,95,449,95,t/T,I>.002?.85:0,gold,5);
      if(p===1)particles(d,80,95,202,95,t/(s.A*s.R),I>.002?.8:0,gold,5);
      d.text('電池',142,51,muted,16);d.text('接続',359,51,muted,16);
      const total=max(.01,(A*U*U+B*other**2)*.5);
      d.bar(58,391,416,24,E/total,'静電エネルギー',blue,fmt(E)+' µJ');
      d.bar(58,453,416,18,H/total,'抵抗で生じた熱',hot,fmt(H)+' µJ');
      const z=d.chart(568,92,275,263,0,u.duration,0,U,'時刻 (ms)','極板間電圧 (V)',{ny:3});
      for(const [key,col] of [['a',blue],['b',green]]){
        const f=q=>transferState(s,q,u)[key];if(d.trace)d.fade(.4,()=>z.plot(f,col));z.plot(f,col,3.7,0,t);z.point(t,f(t),col)
      }
      d.text('A',603,420,blue);d.text('B',673,420,green);d.text('I = '+fmt(I,3)+' mA',748,461,gold,19)
    }}
 }
});
lab('E03','同じ電圧をかけると、電流は何で決まる？',[
 c('p','素子','抵抗器|豆電球|ダイオード',1),r('U','端子電圧',-4,4,.05,2,'V'),
 action('極性を反転',(s,u)=>u.set({U:-s.U})),action('グラフに打点',(s,u)=>{u.data.points.push([s.p,s.U]);u.data.points=u.data.points.slice(-100)}),
 action('一つ戻す',(s,u)=>u.data.points.pop())
],{
 trace:true,axes:['端子電圧','電流'],init:(s,u)=>u.data.points=[],
 presets:[['抵抗器',{p:0,U:2}],['豆電球',{p:1,U:2}],['逆向きダイオード',{p:2,U:-2}]],
 formula:'抵抗器 I = V/20　　豆電球 I = V/[7 + 9√|V|]　　ダイオード I = max(0,V−0.65)/16',
 note:'抵抗値は Ω、電圧は V です。豆電球は温度上昇で抵抗が増す定常状態を近似し、ダイオードは折れ線モデルです。実部品の定格や破壊は扱いません。',
 quiz:['ダイオードに同じ大きさの逆向き電圧を加えると？','ほとんど流れない','同じ大きさの電流が流れる','順方向だけを通しやすい性質が電流電圧曲線の非対称性に表れます。'],
 task:['この素子で消費する電力を求めよう。',1,'電流を A に直し、端子電圧を掛けます。'],
 run({p,U},t,u){
   const current=(v,i=p)=>1000*[v/20,v/(7+9*sqrt(abs(v))),max(0,v-.65)/16][i],I=current(U),col=[blue,gold,green];
   return {v:[['電流',I,'mA'],['消費電力',I*U*.001,'W',4],['電圧÷電流',I?1000*U/I:'—','Ω'],['打点',u.data.points.length,'個']],
    status:['原点を通る直線です。電圧と電流が比例します。','明るくなるほどフィラメントが温まり、電圧を増やしても電流の増え方が小さくなります。','順方向ではしきい値を超えると流れ、逆方向はほぼ流れません。'][p],
    draw(d){
      d.path([[99,122],[341,122],[341,346],[99,346],[99,122]],wire,3);cell(d,99,236,U>=0);d.text(fmt(U)+' V',100,389,ink);
      meter(d,341,231,'A');d.rect(169,99,102,45,base);
      if(!p)res(d,220,122,94,'20 Ω',blue);
      if(p===1){d.line(150,122,289,122,wire);bulb(d,220,122,39,abs(I*U)/600)}
      if(p===2){d.line(167,122,274,122,wire);d.poly([[191,95],[191,149],[243,122]],green);d.line(243,95,243,149,green,4)}
      if(I)d.arrow(I>0?319:243,346,I>0?243:319,346,col[p],4);
      d.text('電流 '+fmt(I,1)+' mA',247,425,col[p]);const z=d.chart(465,74,373,312,-4,4,-220,220,'電圧 (V)','電流 (mA)');
      if(d.trace)for(let i=0;i<3;i++)d.fade(i===p?1:.32,()=>z.plot(v=>current(v,i),col[i],i===p?4:2));
      for(const [i,x] of u.data.points)z.point(x,current(x,i),col[i],6);z.mark(U,I,col[p])
    }}
 }
});

function fallingMagnet(s,t){
 const M=s.v/10,T=2.4/M,sign=s.p?-1:1,D=1.4,fin=2*T+D;
 const v=t<T?-M:t<T+D?0:t<fin?M:0,x=t<T?2.7-M*t:t<T+D?.3:min(2.7,.3+M*(t-T-D));
 const phi=sign*s.n*.045/(1+x*x)**1.5,E=3*sign*s.n*.045*x*v/(1+x*x)**2.5;
 return {T,D,v,x,phi,E,fin}
}
lab('E04','同じ磁石を速く動かすと、検流計の振れは？',[
 c('p','コイルに向ける極','N極|S極'),r('v','磁石の速さ',3,24,1,12,'cm/s'),r('n','コイルの巻数',50,300,10,150,'回')
],{
 len:s=>fallingMagnet(s,0).fin,start:1.58,pace:.85,trace:true,vec:true,pitch:.29,yaw:-.56,
 presets:[['ゆっくり近づける',{v:6}],['速く近づける',{v:20}],['止めたとき',{},s=>fallingMagnet(s,0).T+.6],['遠ざける',{},s=>fallingMagnet(s,0).T+1.4,true]],
 formula:'鎖交磁束 Ψ = NΦ₀/[1 + (x/a)²]^(3/2)　　起電力 V = −dΨ/dt　　I = V/R',
 note:'コイルの半径 a = 10 cm、磁束の基準 Φ₀ = ±0.045 mWb、回路抵抗10 Ω。軸上の磁気双極子を近似した磁束です。自己誘導は無視します。N極を向けた場合の貫通磁束を正に取り、検流計は ±3 mA です。',
 quiz:['同じ経路で磁石を2倍の速さで近づけると、起電力のピークは？','2倍になる','変わらない','同じ磁束変化が半分の時間で起こります。'],
 task:['検流計に流れる電流を符号付きで求めよう。回路の抵抗は10 Ω。',2,'起電力を10 Ωで割ります。mV を使うと mA になります。'],
 run(s,t){
   const {T,D,x,v,phi,E,fin}=fallingMagnet(s,t),X=.68-x;
   return {v:[['磁極までの距離',10*x,'cm'],['起電力',E,'mV',3],['検流計の電流',E/10,'mA',4],['鎖交磁束',phi,'mWb',3]],
    status:v===0?'静止中です。磁束は残っていても、変化しないので検流計はゼロです。':v<0?'近づけています。磁極を逆にすると振れの向きも逆になります。':'遠ざけています。近づけたときと逆向きの電流です。',
    draw(d){
      const z=.68,v0=d.view(),V=d.framed(32,20,492,220,[
        ...v0.ring([-3.36,0,0],.34,0),...v0.ring([z,0,0],.96,0),...v0.ring([1.45,0,0],.6,0),[-3.55,.7,0],[-2.52,.7,0]
      ],99);
      for(let i=0;i<9;i++)V.path(V.ring([z+(i-4)*.041,0,0],.94,0),gold,2.5);
      for(let j=0;j<2;j++){
        const a=X-.67*(j+1),north=!!j===!!s.p,col=north?hot:blue;
        V.box([a,-.25,-.22],[a+.67,.25,.22],col,.96);V.label(north?'N':'S',[a+.32,0,.26],ink,20)
      }
      if(d.vectors&&v)V.arrow([X-.5,.67,0],[X-.5-.42*v,.67,0],green,4);
      if(d.trace)for(let i=-1;i<=1;i++){
        const a=[X,i*.1,0],b=[z+.77,i*.56,0];V.arrow(...(s.p?[b,a]:[a,b]),s.p?blue:hot,2)
      }
      d.gauge(713,171,127,(E/10+3)/6,'検流計','mA',gold,-3,3);
      const z1=d.chart(101,303,717,110,0,fin,-32,32,'時刻 (s)','誘導起電力 (mV)',{ny:2});
      const F=q=>fallingMagnet(s,q).E;if(d.trace)d.fade(.43,()=>z1.plot(F,blue,2,0,fin,420));
      z1.plot(F,gold,3,0,t,440);z1.mark(t,E);
      for(let q of [T,T+D])d.dash(z1.X(q),303,z1.X(q),413,wire)
    }}
 }
});
function motor(s,t,u){
 const B=s.p?-1:1,pol=s.b?-1:1,d=1/240;let q=.21,w=0;
 const I=a=>pol*(s.r?1:cos(a)>=0?1:-1);
 const key=[s.p,s.b,s.r,s.I].join(),step=round(t/d),prev=u.data.motor;
 const resume=prev?.key===key&&prev.step<=step;
 if(resume){q=prev.q;w=prev.w}
 for(let j=resume?prev.step:0;j<step;j++){
   const torque=2.8*B*s.I*I(q)*cos(q);w+=d*(torque-.83*w);q+=w*d
 }
 u.data.motor={key,step,q,w};
 return {q,w,B,I:I(q),N:2.8*B*s.I*I(q)*cos(q)}
}
lab('E05','半回転ごとに電流を反転させるのはなぜ？',[
 c('p','磁場','左から右|右から左'),c('b','電池の向き','正向き|逆向き'),c('r','電流の切り替え','整流子あり|整流子なし'),r('I','電流の大きさ',0,3,.1,1.5,'A')
],{
 len:10,continuous:true,start:1.36,pace:.72,vec:true,trace:true,yaw:-.58,pitch:.37,
 presets:[['整流子あり',{r:0}],['整流子なし',{r:1}],['電池を反転',{b:1,p:0,r:0}],['両方を反転',{b:1,p:1,r:0}]],
 formula:'F = Iℓ × B　　τ = 2.8 I cosθ　　J dω/dt = τ − 0.83ω',
 note:'磁場は一様、長辺は回転軸に平行です。力のモーメントは相対単位で磁場の向きも含めます。J = 1 のモデルで粘性抵抗を入れ、初期角12°、静止から始めます。整流子ありでは半回転ごとにコイル電流を反転します。',
 quiz:['電池と磁場をどちらも反転したとき、回転方向は？','変わらない','逆になる','電流と磁場が両方反転すると、導線が受ける力は元の向きです。'],
 task:['角速度の大きさから毎秒の回転数を求めよう。',3,'角速度の絶対値を2πで割ります。'],
 run(s,t,u){
   const {q,w,B,I,N}=motor(s,t,u),P=(x,z)=>[x*cos(q),x*sin(q),z];
   return {v:[['角速度',w,'rad/s'],['長辺の電流',I*s.I,'A'],['モーメント',N,'相対値'],['回転数',abs(w)/tau,'回/s',3]],
    status:s.I===0?'電流がゼロなので回りません。':s.r?'整流子なしでは力のモーメントが逆転し、やがて釣り合う向きに止まります。':'半回転ごとにコイルの電流が反転し、同じ向きの回転を保ちます。',
    draw(d){
      const v=d.view(316,238,110);v.line([0,0,-1.65],[0,0,1.69],wire,5);
      for(let side of [-1,1]){
        const x=side*1.76,north=side*B<0;v.box([x-.21,-.93,-.82],[x+.21,.93,.82],north?hot:blue,abs(v.W[0])>.79?.18:.8);
        if(abs(v.W[0])<.79)v.label(north?'N':'S',[x,0,.94],ink,24);
        const p=P(side,0);
        if(d.vectors&&s.I>0){v.arrow(p,[p[0],p[1]+.32*I*B*side*s.I,0],green,5);v.arrow(P(side,-side*I*.68),P(side,side*I*.68),gold,4)}
      }
      if(d.trace)for(const z of [-.48,.48])v.arrow([-1.47*B,0,z],[1.47*B,0,z],blue,2.3);
      v.path([P(-1,1),P(1,1),P(1,-1),P(-1,-1),P(-1,1)],wire,3);
      for(const j of [-1,1]){
        const ang=q+PI*(j<0?1:0);
        v.path(seq(26,i=>[.21*cos(ang+i*.116),.21*sin(ang+i*.116),1.46]),s.r?steel:j===I?hot:blue,12)
      }
      d.text('電流',124,43,gold);d.text('導線が受ける力',286,43,green);d.text('磁場',458,43,blue);
      const X=732,Y=228;
      d.circle(X,Y,102,null,steel,2);
      d.text('回転軸から見る',X,72);
      d.line(X-92*cos(q),Y+92*sin(q),X+92*cos(q),Y-92*sin(q),wire,4);
      for(const j of [-1,1]){
        const x=X+j*92*cos(q),y=Y-j*92*sin(q);d.circle(x,y,17,dark,gold);
        symbol(d,x,y,I*j*s.I,gold,13);if(s.I)d.vec(x,y,x,y-j*B*I*52,green,4)
      }
      d.text(s.r?'電流は反転しない':'整流子で電流を反転',X,386,muted,18);d.text('⊙ 手前へ　⊗ 奥へ',X,427,gold,17)
    }}
 }
});
lab('E06','2つの電池が押し合うと、中央の電流は？',[
 r('a','左の起電力',1,12,.5,6,'V'),r('b','右の起電力（符号付き）',-12,12,.5,-3,'V'),r('r','左の抵抗',2,12,1,4,'Ω'),r('s','右の抵抗',2,12,1,4,'Ω'),r('R','共有抵抗',2,16,1,6,'Ω')
],{
 vec:true,trace:true,axes:['右の起電力（符号付き）','共有枝'],
 presets:[['中央で打ち消す',{a:6,b:-6,r:4,s:4}],['中央を下向き',{a:6,b:3}],['中央を上向き',{a:6,b:-10,r:4,s:4}]],
 formula:'(E左 − V)/R左 + (E右 − V)/R右 = V/R中央',
 note:'下の共通点を0 Vとします。左右の枝は電源から上の節点へ、中央は下向きを正と仮定します。電池の内部抵抗と導線抵抗はゼロです。破線は正と仮定した向き、実線矢印は実際の電流です。',
 quiz:['仮定した向きで求めた枝の電流が負の値なら？','実際には仮定と逆向き','電流は流れていない','符号を使うと、向きを決め打ちせずに連立方程式を解けます。'],
 task:['共有抵抗を下向きに通る電流を求めよう。',2,'左右から上の節点に入る電流を、符号付きで足します。'],
 run({a,b,r,s,R}){
   const V=(a/r+b/s)/(1/r+1/s+1/R),I=(a-V)/r,J=(b-V)/s,K=V/R;
   return {v:[['左から',I,'A',3],['右から',J,'A',3],['共有枝',K,'A',3],['節点電位',V,'V',3]],
    status:abs(K)<1e-8?'左右の電流が打ち消し合い、共有抵抗には電流が流れません。':'中央は'+(K>0?'下向き':'上向き')+'です。上の節点で、左からの電流と右からの電流の和が共有枝の電流に一致します。',
    draw(d){
      d.path([[121,131],[121,375],[775,375],[775,131],[121,131]],wire,3);d.line(448,131,448,375,wire,3);
      cell(d,121,252,true);cell(d,775,252,b>=0);d.text(a+' V',48,254,hot,17);d.text(abs(b)+' V',849,288,blue,17);
      res(d,275,131,103,r+' Ω');res(d,615,131,103,s+' Ω');res(d,448,252,86,R+' Ω',gold,true);
      d.circle(448,131,7,green);d.circle(448,375,6,wire);d.text('V = '+fmt(V)+' V',448,104,green,18);d.scaleText('0 V',448,409);
      for(const [x,y,dx,dy,Z,col] of [[262,55,98,0,I,blue],[635,55,-98,0,J,hot],[384,249,0,102,K,green]]){
        const sign=Math.sign(Z);if(d.trace){d.dash(x-dx*.55+13*(!!dy),y-dy*.55+15*(!!dx),x+dx*.55+13*(!!dy),y+dy*.55+15*(!!dx));d.text('+',x+dx*.72+13*(!!dy),y+dy*.7+15*(!!dx),muted,15)}
        if(sign)d.vec(x-sign*dx*.5,y-sign*dy*.5,x+sign*dx*.5,y+sign*dy*.5,col,4);
        d.text(fmt(Z,3)+' A',x-(dy?79:0),y-(dx?27:0),col,18)
      }
      d.text('仮定した向きに対する符号を表示',446,452,muted,17)
    }}
 }
});

function symbol(d,x,y,k,col=gold,r=11){
 d.circle(x,y,r,dark,col,1.7);if(k>0)d.circle(x,y,r*.35,col);if(k<0)for(const sign of [-1,1])d.line(x-.54*r,y-.54*r*sign,x+.54*r,y+.54*r*sign,col,2.5)
}
function metal(d,x,y,r,q,n=12){
 d.ball(x,y,r,steel);
 if(!q)return;
 const N=min(n,max(1,round(abs(q))));
 for(let j=0;j<N;j++)mark(d,x+(r-16)*cos(j*tau/N),y+(r-16)*sin(j*tau/N),q,null,10)
}
lab('E07','こすると増えるのは、正電荷？ 電子？',[
 c('p','こすり合わせる組','Aが電子を受け取る|Aが電子を失う'),r('n','移動する電子の数',2,16,2,8,'個'),
 c('m','実験の段階','こする前|こすって離す|金属球に接触|球を離す',1)
],{
 len:3,start:2.6,pace:.84,trace:true,idle:s=>s.m===0||s.m===3,
 onControl(s,key,u){if(key==='m')u.at(0,s.m===1||s.m===2)},
 presets:[['こする',{m:1}],['接触して分配',{m:2}],['分離後',{m:3},0]],
 formula:'Q = ne　　Q全体 = Q布 + QA + QB = 0　　e ≈ 1.60×10⁻¹⁹ C',
 note:'電子の数を少なくした模式模型です。材質の組で帯電の向きを選びます。こすった後のAと同じ半径の金属球Bを、周囲の電場の影響がない所で接触させ、対称に分配されるものとします。動くのは電子です。',
 quiz:['電子を8個受け取った球Aを同じ大きさの中性の球Bに触れさせ、離すと？','各球は −4e','両方とも中性','同じ形・同じ周囲の条件なら、合計 −8e の電荷を等しく分けます。'],
 task:['球Bにある正味の電気量を e の倍数で求めよう。',2,'最初は中性で、系全体の電荷が保存されます。Aと布の電荷の和と反対符号です。'],
 run({p,n,m},t){
   const sign=p?1:-1,k=m===0?0:m===1?round(n*clamp(t/2.5)):n,b=m<2?0:m===2?round(.5*n*clamp(t/2.5)):n/2,a=k-b;
   return {v:[['布の電荷',-sign*k,'e'],['球Aの電荷',sign*a,'e'],['球Bの電荷',sign*b,'e'],['合計',0,'e']],
    status:['全体も各物体も中性です。電子の移動方向を選びましょう。','電子の数が増えた方が負、減った方が正になります。','導体同士が触れると、電子が移動し、余分な電荷を分け合います。','球を離した後も各球に同符号の電荷が残ります。'][m],
    draw(d){
      const x=m===2?401:446,y=m===2?581:734,F=m===1&&t<2.5?x-147:147,h=232;
      d.rect(F-55,h-105,110,210,'#514266',lilac,3);
      for(let j=0;j<k;j++)mark(d,F-32+32*(j%3),h-80+32*floor(j/3),-sign);
      metal(d,x,h,90,sign*a,16);metal(d,y,h,90,sign*b,16);
      for(const [z,l] of [[F,'布'],[x,'金属球 A'],[y,'金属球 B']])d.text(l,z,82,ink,19);
      if((m===1||m===2)&&t<2.5){
        const from=m===1?F:x,to=m===1?x:y,fr=sign<0?from:to,end=sign<0?to:from;
        d.arrow(fr,334,end,334,blue,3);mark(d,mix(fr,end,(t*2)%1),334,-1,null,13);
      }
      if(d.trace){
        d.line(72,394,828,394,steel,1.5);
        for(const [at,net] of [[F,-sign*k],[x,sign*a],[y,sign*b]]){
          d.line(at,394,at,394-3*net,net>=0?hot:blue,13);
          d.text((net>0?'+':'')+net+'e',at,464,net>0?hot:net<0?blue:muted,17)
        }
      }
      d.text((m===1||m===2)&&t<2.5?'電子の移動':'全体の電荷は 0',442,31,green,18)
    }}
 }
});
function induction(s,t){
 const {order:o}=s,phase=clamp(t,0,6),side=o===0;
 const approach=q=>clamp(q/.9);
 const near=approach(phase)*(1-approach(phase-(side?3.65:2.15))),gap=approach(phase-(side?2.15:3.65));
 const remaining=side&&phase>=2.15?1:near;
 return {near,gap,Q:(s.sign?1:-1)*round(s.n*remaining)}
}
lab('E08','帯電棒と導体球、どちらを先に離す？',[
 c('sign','帯電棒','正の棒|負の棒'),c('order','実験の順序','球を先に離す|棒を先に離す'),r('n','誘導の強さ',3,11,1,7,'目盛'),
 action('棒を近づける',(s,u)=>u.at(1.8)),action('最初の操作へ',(s,u)=>u.at(3.2)),action('最後まで',(s,u)=>u.at(6))
],{
 len:6,start:1.45,pace:.81,vec:true,
 presets:[['球から離す',{order:0}],['棒から離す',{order:1}],['棒を逆にする',(s,u)=>u.set({sign:1-s.sign},0,true)]],
 formula:'QA + QB = 0　　球が離れた後は、各球の正味電荷がそれぞれ保存される。',
 note:'最初は接した中性の2球です。棒は球に接触させません。誘導電荷の個数と配置は見やすくした模式図です。1個の記号は相対的な電気量1単位を表します。',
 quiz:['正の棒を左から近づけ、棒があるうちに2球を分離します。左の球に残る電荷は？','負',['正','ゼロ'],'正の棒に引き寄せられた電子が、球を分けた後は右の球へ戻れません。'],
 task:['右の球の正味電荷を図の相対単位で求めよう。',1,'2球の合計はゼロです。分離後に棒を取り去っても各球の電荷は変わりません。'],
 run(s,t){
   const {near,gap,Q}=induction(s,t),X=431,Y=629+121*gap,b=70+151*near;
   return {v:[['左の球',Q,'単位'],['右の球',-Q,'単位'],['合計',0,'単位'],['球の状態',gap>0?'分離':'接触','']],
    status:t<1?'帯電棒を近づけています。':t<2.15?'2球は接触中です。内部で電子が移り、電荷が偏りました。':gap>0?(Q?'球を先に分けると、棒を離しても逆符号の電荷が残ります。':'棒を先に離したので、どちらの球も電気的に中性です。'):'まだ2球が接しているので、棒を遠ざけると電子が戻ります。',
    draw(d){
      d.rect(b-48,113,96,213,s.sign?'#305a83':'#773b40',s.sign?blue:hot);
      for(let j=0;j<5;j++)mark(d,b,140+40*j,s.sign?-1:1);
      d.text('帯電棒',b,80,s.sign?blue:hot);
      for(const [x,sign,pos] of [[X,1,'左の球'],[Y,-1,'右の球']]){
        d.line(x,314,x,390,steel,12);d.line(x-50,393,x+50,393,wire,6);d.ball(x,218,99,steel);
        const n=abs(Q);
        for(let i=0;i<n;i++){
          const a=(sign===1?PI:0)+((i+.5)/n-.5)*(tau-3.5*near);
          mark(d,x+80*cos(a),218+80*sin(a),sign*Q,null,11)
        }
        d.text(pos,x,80);d.text(Q?(sign*Q>0?'正':'負'):'中性',x,218,Q?(sign*Q>0?hot:blue):ink,23)
      }
      if(d.vectors&&((t>0&&t<.9)||(s.order&&t>=2.15&&t<3.05))){
        const a=(s.sign?-1:1)*(t<1?1:-1);d.arrow(530+80*a,346,530-80*a,346,blue,4);d.text('電子',532,372,blue,18)
      }
      d.text(s.order?'棒を遠ざける → 球を分ける':'球を分ける → 棒を遠ざける',442,448,green,20)
    }}
 }
});
const nodes3D=n=>seq(n,i=>{const y=2*(i+.5)/n-1,r=sqrt(1-y*y),a=i*2.3999632297;return [r*cos(a),y,r*sin(a)]});
function sphere(d,v,R,col,solid=false){
 const [x,y]=v.p([0,0,0]);d.circle(x,y,R*v.k,solid?col+'18':null,col,1.7);
 for(const j of [0,1,2])v.path(v.ring([0,0,0],R,j),col,1.6);
}
lab('E09','同じ電荷でも、球の内部の電場は？',[
 c('kind','帯電のしかた','導体球|一様な絶縁体球'),r('R','物体の半径',5,15,.5,10,'cm'),r('x','ガウス球の半径',0,22,.5,6,'cm'),r('q','全電荷',-8,8,.5,3,'nC')
],{
 vec:true,trace:true,axes:['ガウス球の半径','動径方向の電場'],
 presets:[['金属の内部',{kind:0,x:6,R:10}],['絶縁体の内部',{kind:1,x:6,R:10}],['球の外側',{x:18}],['負の電荷',{q:-3}]],
 formula:'E × 4πr² = Q内/ε₀　　一様な絶縁体球の内部 Q内 = Q(r/R)³',
 note:'球は孤立し、静電平衡と球対称を仮定します。導体の表面 r = R は表面のすぐ外側の値を表示します。電場の正は外向き。矢印の長さは見やすく調整し、黄の網がガウス面です。',
 quiz:['半径と総電荷が同じで球の外側の同じ点なら、電場は？','どちらも同じ','導体球が常に強い','ガウス面に含む総電荷が等しく、球対称なので外部の電場は一致します。'],
 task:['現在のガウス球に含まれる電荷を求めよう。',0,'導体球の内側ならゼロ、一様分布の内側なら体積比 r³/R³ を使います。'],
 run({R,x,q,kind}){
   const Qin=(z,k=kind)=>z>=R?q:k?q*(z/R)**3:0,F=(z,k=kind)=>z?ke*Qin(z,k)/((z*.01)**2):0,E=F(x);
   return {v:[['包む電荷',Qin(x),'nC',4],['動径方向の電場',E,'N/C',2],['電束',Qin(x)*1e-9/eps,'N·m²/C',2]],
    status:x>=R?'ガウス球は全電荷を包むので、どちらも同じ電場です。':kind?'包む電荷は半径の3乗、ガウス面積は2乗です。電場の大きさは半径に比例します。':'電荷は導体の表面に分布します。静電平衡で内部の電場はゼロです。',
    draw(d){
      const v=d.view(243,250,191/max(14,x+(E&&d.vectors?min(4.6,1+sqrt(abs(E))*.04):0),R)),col=q<0?blue:hot;
      sphere(d,v,R,steel,true);
      if(q)v.sorted(nodes3D(38).map((p,i)=>V.mul(p,R*(kind?Math.cbrt(((i*17)%38+.4)/38):1)))).forEach(p=>d.fade(v.depth(p)<0?.47:.91,()=>mark(d,...v.p(p),q,col,6.5)));
      if(x)sphere(d,v,x,gold);
      if(E&&d.vectors)v.sorted(nodes3D(17)).forEach(p=>{
        const a=V.mul(p,x),b=V.mul(p,x+min(4.6,1+sqrt(abs(E))*.04));v.arrow(...(E>0?[a,b]:[b,a]),green,2.5,8)
      });
      const m=max(1,abs(F(R)))*1.1,z=d.chart(552,104,289,270,0,22,q<0?-m:0,q<0?0:m,'半径 (cm)','電場 (N/C)',{ny:3});
      for(const [k,c] of [[0,blue],[1,hot]])if(d.trace||k===kind)d.fade(kind===k?1:.45,()=>z.plot(a=>F(a,k),c,kind===k?3.5:2,0,22,320));
      z.mark(x,E,gold);d.text('導体',620,455,blue,18);d.text('絶縁体',748,455,hot,18);d.text('ガウス面',239,28,gold,18)
    }}
 }
});
lab('E10','空洞の内側と外側、どこまで電場が届く？',[
 c('loc','点電荷の位置','球の外側|空洞の中心'),c('earth','導体の状態','孤立・初め中性|接地'),r('q','点電荷',-6,6,.5,3,'nC'),r('D','外の点電荷まで',19,35,1,25,'cm')
],{
 vec:true,trace:true,disable:(s,k)=>k==='D'&&!!s.loc,pitch:.32,yaw:-.39,
 presets:[['外から帯電',{loc:0,earth:0}],['空洞に置く',{loc:1,earth:0}],['空洞内で接地',{loc:1,earth:1}]],
 formula:'金属内部 E = 0　　Q内壁 = −Q空洞　　孤立中性なら Q外壁 = −Q内壁',
 note:'球殻の内半径8 cm、外半径15 cm。空洞内の点電荷は中心に置きます。外部点電荷のときは球の鏡像解から外壁電荷密度の符号を表示します。接地時の外壁総電荷は外部電荷に対して −QR/D です。記号の数は模式的です。',
 quiz:['初め中性の孤立導体の空洞に +Q を置くと、内壁と外壁の総電荷は？','内壁 −Q、外壁 +Q',['内壁と外壁がともに0','内壁 +Q、外壁 −Q'],'金属部分で電場をゼロにするため、内壁には −Q が必要です。'],
 task:['内壁に現れる電荷の合計を求めよう。',0,'金属内に取ったガウス面の電束はゼロなので、空洞の電荷と内壁の電荷は打ち消し合います。'],
 run({loc,earth,q,D}){
   const inner=loc?-q:0,outer=loc?(earth?0:q):earth?-15*q/D:0;
   return {v:[['内壁の総電荷',inner,'nC'],['外壁の総電荷',outer,'nC',3],['金属内の電場',0,'N/C'],['導体の総電荷',inner+outer,'nC']],
    status:loc?(earth?'接地すると外壁の電荷はなくなり、外部の電場はゼロです。':'中心電荷と内壁の電荷が打ち消し合い、外壁には同符号の電荷が残ります。'):'外に電荷を置いても、閉じた導体の空洞には電場が入りません。',
    draw(d){
      const v0=d.view(0,0,1),[px,py]=v0.p([loc?0:D,0,0]),k=min(10,502/(max(15,abs(px))+15),372/(max(15,abs(py))+15));
      const X=274-.5*k*Math.sign(px)*max(abs(px)-15,0),Y=207-.5*k*Math.sign(py)*max(abs(py)-15,0),v=d.view(X,Y,k);
      sphere(d,v,15,steel,true);sphere(d,v,8,wire);
      for(const n of v.sorted(nodes3D(65))){
        const density=loc?outer:q*(-15*(D*D-225)/(D*D+225-30*D*n[0])**1.5+(earth?0:15/D));
        if(abs(density)>.001)d.fade(v.depth(n)<0?.36:.95,()=>mark(d,...v.p(V.mul(n,15)),density,null,clamp(5+abs(density)*2,5,10)))
      }
      if(inner)for(const n of nodes3D(15)){
        d.fade(v.depth(n)<0?.52:1,()=>mark(d,...v.p(V.mul(n,8)),inner,null,7));
        if(d.vectors){const a=V.mul(n,2.2),b=V.mul(n,6.6);v.arrow(...(q>0?[a,b]:[b,a]),gold,2,6)}
      }
      if(q)mark(d,...v.p([loc?0:D,0,0]),q,null,15);
      if(earth){d.line(X,Y+15*k,X,Y+15*k+39,green,3);for(let i=0;i<3;i++)d.line(X-27+i*7,Y+15*k+39+i*7,X+27-i*7,Y+15*k+39+i*7,green,2.5)}
      d.text('中心断面',713,60,ink,19);d.circle(720,229,112,steel);d.circle(720,229,60,dark,wire);
      d.text('E = 0',721,316,ink,18);if(loc&&q)mark(d,720,229,q);else d.text('E = 0',720,229,green,17);
      if(d.trace)d.dashed(()=>d.circle(720,229,87,null,gold,2));
      d.text('金属内のガウス面',720,393,gold,18);d.text(earth?'接地':'孤立',720,445,green,19)
    }}
 }
});

lab('E11','電位が0の場所で、電場も0になる？',[
 r('a','左の電荷',-4,4,.5,2,'nC'),r('b','右の電荷',-4,4,.5,-2,'nC'),r('D','電荷の間隔',.6,2.4,.1,1.6,'m'),
 r('x','点Aの横位置',-1.8,1.8,.1,0,'m'),r('y','点Bの横位置',-1.8,1.8,.1,.9,'m'),r('z','断面の奥行き',-1.2,1.2,.1,0,'m')
],{
 vec:true,trace:true,pitch:.52,yaw:-.42,hint:'右の断面図でA・Bをドラッグ',
 presets:[['異符号の中央',{a:2,b:-2,x:0,z:0}],['同符号の中央',{a:2,b:2,x:0,z:0}],['断面をずらす',{z:.8}]],
 formula:'V = Σ kQ/r　　Eₓ = −∂V/∂x　　Eᵤ = −∂V/∂u',
 note:'電荷の0.25 m上の水平面で電位を求め、高さを電位に対応させます。右図は選んだ奥行き u での切り口です。黄の矢印は水平面に沿う電場で、表の値は x 成分です。電位の基準は無限遠です。',
 quiz:['等しい大きさの正負の点電荷の中央で、電位が0でも電場は？','正から負へ向く','必ず0になる','電位は打ち消し合いますが、電場はベクトルで足し合わせます。'],
 task:['AからBへの電位の変化を求めよう。',2,'終点Bの電位から始点Aの電位を引きます。'],
 run({a,b,D,x,y,z}){
   const f=(q,u=z)=>ke*(a/hypot(q+D/2,u,.25)+b/hypot(q-D/2,u,.25));
   const ex=(q,u=z)=>ke*(a*(q+D/2)/hypot(q+D/2,u,.25)**3+b*(q-D/2)/hypot(q-D/2,u,.25)**3);
   const ez=ke*z*(a/hypot(x+D/2,z,.25)**3+b/hypot(x-D/2,z,.25)**3),scale=max(20,...seq(61,j=>abs(f(-1.8+j*.06,0))));
   return {v:[['Aの電位',f(x),'V'],['Bの電位',f(y),'V'],['B − A',f(y)-f(x),'V'],['Aの電場 x 成分',ex(x),'V/m']],
    status:abs(f(x))<.05&&abs(ex(x))>.01?'Aの電位はゼロでも斜面に傾きがあります。電場はゼロではありません。':'電位が最も急に下がる方向が、面に沿う電場の向きです。白い線が選んだ断面です。',
    draw(d,u){
      const v=d.view(265,237,106),P=(x,z)=>[x,1.27*f(x,z)/scale,z];
      for(let j=0;j<24;j++)for(let i=0;i<36;i++){
        const m=(v.W[0]>0?i:35-i)/10-1.8,n=(v.W[2]>0?j:23-j)/10-1.2;
        const arr=[[m,n],[m+.1,n],[m+.1,n+.1],[m,n+.1]].map(a=>P(...a)),q=arr[0][1];
        v.poly(arr,'hsl('+(q<0?209:14)+' 75% '+(24+abs(q)*26)+'%)','#123048',.8)
      }
      if(d.trace)v.path(seq(81,i=>P(-1.8+3.6*i/80,z)),wire,2.5);
      const E=V.unit([ex(x),0,ez]);if(d.vectors)v.arrow(P(x,z),V.add(P(x,z),V.mul(E,.7)),gold,4);
      const q=d.chart(578,101,274,257,-1.8,1.8,-scale*1.08,scale*1.08,'横位置 (m)','指定した断面の電位 (V)');
      q.plot(a=>f(a),wire);
      for(let [value,col,key,label] of [[x,gold,'x','A'],[y,green,'y','B']]){
        d.ball(...v.p(P(value,z)),8,col);q.mark(value,f(value),col);d.text(label,q.X(value),q.Y(f(value))-26,col);
        d.handle(q.X(value),q.Y(f(value)),i=>u.set({[key]:3.6*(i-q.x)/q.w-1.8}),21)
      }
      d.text('正の電位',121,43,hot);d.text('負の電位',299,43,blue);d.text('電場は傾きと逆向き',722,446,gold,17)
    }}
 }
});
lab('E12','極板を出た後も、電子線は曲がる？',[
 c('p','入射する粒子','電子|同じ質量の正電荷'),r('U','上板 − 下板',-100,100,5,60,'V'),r('v','入射速度',6,24,.5,12,'×10⁶ m/s'),r('d','極板間隔',2,6,.5,4,'cm')
],{
 len:s=>flight(s).end,pace:2.8,timeUnit:'ns',start:8,vec:true,trace:true,
 presets:[['電子',{p:0,U:60}],['電圧を反転',{p:0,U:-60}],['正電荷に変更',{p:1,U:60}],['電場を消す',{U:0}]],
 formula:'aᵧ = (q/m)(−ΔV/d)　　極板内 y = aᵧt²/2　　外では vy が一定',
 note:'極板の長さは8 cm、入射点は中央です。上向きが正です。|q|/m = 1.759×10¹¹ C/kg とし、縁の電場・重力・相対論的効果を無視します。極板に当たればそこで終了します。',
 quiz:['電子が極板を出ると、鉛直方向の速度は？','出口での値を保つ','すぐ0になる','電場がない領域では加速度がゼロです。速度がゼロになるわけではありません。'],
 task:['極板の間の電場の大きさを求めよう。',0,'電位差の絶対値を m に直した極板間隔で割ります。'],
 run(s,t){
   const {a,inside,end,hit,Y}=flight(s),x=s.v*.1*t,y=Y(t),vy=a*min(t,inside);
   return {v:[['電場の大きさ',100*abs(s.U)/s.d,'V/m'],['水平距離',x,'cm'],['上下の変位',y,'cm',3],['上下の速度',vy*10,'×10⁶ m/s',3]],
    status:hit&&t>=end?'極板に到達しました。電圧を下げるか、入射速度を上げて比べましょう。':t<inside?'極板内では電場による力が働き、放物線を描きます。':'極板の外には力が働かず、出口での接線に沿って直進します。',
    draw(d){
      const X=x=>82+x*50,J=y=>246-y*min(48,172/max(3,abs(Y(end)))),col=s.p?hot:blue;
      d.dash(40,246,847,246,muted);d.dash(X(8),65,X(8),432,wire);
      for(const sign of [1,-1]){
        const j=J(sign*s.d/2),C=!s.U?steel:s.U*sign>0?hot:blue;d.line(82,j,482,j,C,10);
        if(s.U)for(let k=0;k<9;k++)d.text(s.U*sign>0?'+':'−',101+k*45,j-sign*20,C,18)
      }
      if(s.U&&d.vectors)for(let i=0;i<7;i++)d.fade(.45,()=>d.arrow(113+55*i,J(Math.sign(s.U)*s.d*.41),113+55*i,J(-Math.sign(s.U)*s.d*.41),green,2.7));
      const path=q=>[X(.1*s.v*q),J(Y(q))];if(d.trace)d.dashed(()=>d.path(seq(100,i=>path(end*i/99)),steel));
      d.path(seq(100,i=>path(t*i/99)),gold,4);const [px,py]=path(t);
      d.vec(px,py,px+s.v*2.2,py+(J(vy)-246)*.44,gold,4);mark(d,px,py,s.p?1:-1,col,11);
      d.text('一様な電場',271,40,green);d.text('電場なし',681,40,muted);d.text('極板の長さ 8 cm',278,452,ink,18);
      d.text(hit?'極板に当たる':'出口からは直線',678,452,gold,18)
    }}
 }
});
function flight({p,U,v,d}){
 const a=(p?-1:1)*em*(100*U/d)*1e-16,inside=80/v,collision=a?sqrt(d/abs(a)):Infinity,hit=collision<=inside,end=hit?collision:150/v;
 const Y=t=>{const q=min(t,inside);return a*q*(t-q/2)};
 return {a,inside,hit,end,Y}
}
function plates(d,gap,mode,amount,V,Q,offset=.5,ratio=2){
 const x=82,w=390,y=212,H=gap*14+35;
 for(const sign of [-1,1]){
   const col=sign<0?hot:blue,Y=y+sign*H*.5;d.rect(x,Y-5,w,10,col);
   const n=round(clamp(Q/7,3,20));for(let i=0;i<n;i++)d.text(sign<0?'+':'−',x+12+(w-24)*i/(n-1),Y+sign*22,col,17)
 }
 const a=x+w*(1-amount),h=amount*H,b=y-H/2+(H-h)*offset;
 if(!mode){
   if(amount>0){
     d.rect(a,y-H/2+6,w*amount,H-12,'#5f5197aa',lilac,1.8,2);
     for(let i=0;i<amount*9-.4;i++){
       const u=a+20+41*i;d.text('−',u,y-H/2+20,lilac,17);d.text('+',u,y+H/2-20,lilac,17)
     }
   }
   if(d.vectors)for(let i=0;i<9;i++)d.arrow(x+27+42*i,y-H*.22,x+27+42*i,y+H*.22,green,2)
 }else{
   if(amount>0){d.rect(x,b,w,h,steel,wire,2,2);if(h>30)d.text('金属内 E = 0',x+w/2,b+h/2,ink,17)}
   if(d.vectors)for(let i=0;i<8;i++){
     const X=x+32+i*46;d.arrow(X,y-H/2+7,X,b-3,green,2,7);d.arrow(X,b+h+3,X,y+H/2-7,green,2,7)
   }
 }
 d.text('極板間 '+fmt(V)+' V',274,49,ink,21);
}
lab('E13','誘電体を横から差し込むと、何が一定？',[
 c('p','電池','接続したまま|充電後に外す'),r('s','差し込んだ面積の割合',0,100,1,50,'%'),r('k','比誘電率',1,6,.1,3),volts
],{
 vec:true,trace:true,hint:'紫の板の左端をドラッグ',axes:['差し込んだ面積の割合','電気容量'],
 presets:[['電池につなぐ',{p:0,s:80}],['電池を外す',{p:1,s:80}],['板を抜く',{s:0}]],
 formula:'C = C₀[(1−x) + εᵣx]　　接続時 Q = CV₀　　切断時 V = C₀V₀/C',
 note:'誘電体なしで C₀ = 20 pF。極板間全体の厚さを満たす誘電体を右から入れます。切断時は板を入れる前に初期電圧まで充電してから電池を外します。縁の電場は無視します。',
 quiz:['電池を外し、比誘電率が1より大きい板を深く入れると電圧は？','下がる','上がる','電荷を保ったまま電気容量が増えるためです。'],
 task:['誘電体を入れたときの電気容量を求めよう。最初は20 pF。',0,'空気部分と誘電体部分を同じ電圧の並列接続として足します。'],
 run({p,s,k,U}){
   const x=s/100,C=20*(1+(k-1)*x),Q=(p?20:C)*U,V=Q/C;
   return {v:[['電気容量',C,'pF'],['極板電圧',V,'V'],['電気量',Q,'pC'],['静電エネルギー',Q*V/2,'pJ']],
    status:p?'電池を外しているので電荷は一定です。容量が増えるほど電圧が下がります。':'電池が電圧を保つので、容量が増えると極板の電荷が増えます。',
    draw(d,u){
      plates(d,10,0,x,V,Q/3);d.handle(472-390*x,211,i=>u.set({s:100*(472-i)/390}));
      d.text('空気',137,356,wire,19);d.text('誘電体',386,356,lilac,19);
      const z=d.chart(563,104,283,253,0,100,0,max(U*1.2,p?U:20*k*U), '面積割合 (%)',p?'電圧 (V)':'電気量 (pC)');
      const f=q=>p?U/(1+(k-1)*q/100):20*U*(1+(k-1)*q/100);
      if(d.trace)z.plot(f,p?green:gold);z.mark(s,f(s));d.text(p?'電荷が一定':'電圧が一定',271,429,gold)
    }}
 }
});
lab('E14','浮いた金属板を動かすと、電気容量は変わる？',[
 r('d','極板間隔',5,12,.5,10,'mm'),r('h','金属板の厚さ',.5,8,.5,3,'mm'),r('x','上側の隙間の割合',10,90,1,30,'%'),volts
],{
 adjust(s,k){if(k==='h'&&s.h>=s.d)s.d=s.h+1;else s.h=min(s.d-.5,s.h)},
 trace:true,vec:true,hint:'金属板を上下にドラッグ',axes:['金属板の厚さ','電気容量'],
 presets:[['上に寄せる',{x:15}],['下に寄せる',{x:85}],['厚さを増す',{d:10,h:6}]],
 formula:'C = ε₀ S/(d − h)　　隙間の E = V/(d − h)',
 note:'面積100 cm²の平行板です。中性の金属板を非接触で挟みます。電池を接続したまま、下の極板を電位0とします。隙間の割合は空気部分の合計に対する上側の割合です。ε₀ ≈ 8.85×10⁻¹² F/m。',
 quiz:['厚さを保って金属板を平行移動すると容量は？','一定','中央で最大','上下の隙間の合計は変わりません。'],
 task:['浮いた金属板の電位を求めよう。下の極板は0 V。',2,'全電圧に、下の隙間が上下の隙間の合計に占める割合を掛けます。'],
 run({d:D,h,x,U}){
   const a=(D-h)*x/100,C=eps*.01/(.001*(D-h))*1e12,E=U/(D-h),V=U-E*a;
   const f=q=>U-E*(q-clamp(q-a,0,h));
   return {v:[['電気容量',C,'pF',3],['隙間の電場',E*1000,'V/m'],['金属板の電位',V,'V'],['隙間の合計',D-h,'mm']],
    status:'グラフが水平な区間では電場がゼロです。板を上下に動かすと金属の電位が変わり、容量は保たれます。',
    draw(d,u){
      plates(d,D,1,h/D,U,C*U,x/100);const H=D*14+35,y=212+H*((a+h/2)/D-.5);
      d.handle(150,y,(i,j)=>u.set({x:100*((j-212)/H+.5-h/(2*D))/(1-h/D)}));
      d.text('上の空気層 '+fmt(a)+' mm',252,373,green,17);d.text('下の空気層 '+fmt(D-h-a)+' mm',252,411,green,17);
      const z=d.chart(563,108,283,248,0,D,0,U,'上板からの距離 (mm)','電位 (V)');
      if(d.trace)z.clip(()=>d.rect(z.X(a),108,z.X(a+h)-z.X(a),248,steel+'7b'));
      z.plot(f,gold,3);z.point(a+h/2,V,gold);d.text('金属内は水平',696,442,muted,18)
    }}
 }
});
lab('E15','細い線と長い線、抵抗が大きくなるのは？',[
 c('p','材質','ニクロム|銅|鉄'),r('L','長さ',.2,2,.05,1,'m'),r('D','直径',.1,1,.05,.4,'mm'),c('axis','グラフの横軸','長さ|直径|断面積の逆数',1)
],{
 trace:true,axes:['長さ','抵抗'],
 presets:[['基準の線',{L:1,D:.4}],['長さ2倍',{L:2,D:.4}],['直径2倍',{L:1,D:.8}]],
 formula:'S = πd²/4　　R = ρL/S',
 note:'温度は一定とし、抵抗率の例をニクロム1.1×10⁻⁶、銅1.7×10⁻⁸、鉄1.0×10⁻⁷ Ω·m とします。断面を拡大し、長さと直径の縮尺を変えています。',
 quiz:['抵抗率と長さを変えずに直径を2倍にすると、抵抗は？','4分の1',['半分','2倍'],'断面積が4倍になるため、抵抗は4分の1です。'],
 task:['直径から断面積を求めよう。',0,'直径を2で割ってから2乗し、πを掛けます。'],
 run({p,L,D,axis}){
   const S=PI*D*D/4,rho=[1.1,.017,.1][p],R=rho*L/S,inv=1/S;
   return {v:[['断面積',S,'mm²',4],['抵抗',R,'Ω',4],['断面積の逆数',inv,'mm⁻²',3],['抵抗率',rho,'µΩ·m',3]],
    status:'長さに比例し、直径の2乗に反比例します。断面積の逆数を横軸にすると直線になります。',
    draw(d){
      const r=30*D,x=55+184*L,col=[wire,hot,steel][p];
      d.rect(55,145-r,x-55,2*r,d.grad(0,145-r,0,145+r,[steel,col,dark]),null,0,0);d.ellipse(x,145,9*D,r,col,ink,1.5);
      d.dim(55,86,x,86,'',wire);d.text('長さ '+fmt(L)+' m',222,49);
      d.circle(230,307,98*D,col,ink,2);d.dim(230-98*D,307,230+98*D,307,'',dark);
      d.text('断面の直径 '+fmt(D)+' mm',229,439,blue);
      const v=[L,D,inv][axis],lo=[0,.1,0][axis],hi=[2,1,130][axis],F=x=>[rho*x/S,rho*L*4/(PI*x*x),rho*L*x][axis];
      const z=d.chart(548,88,290,286,lo,hi,0,max(F(lo),F(hi)),['長さ (m)','直径 (mm)','断面積の逆数 (mm⁻²)'][axis],'抵抗 (Ω)');
      if(d.trace)z.plot(F,blue,3);z.mark(v,R)
    }}
 }
});

lab('E16','抵抗が大きい方が、いつもよく温まる？',[
 c('p','接続','直列|並列'),r('a','抵抗A',3,24,1,6,'Ω'),r('b','抵抗B',3,24,1,12,'Ω'),r('U','電池の電圧',3,12,.5,9,'V'),r('m','水の質量（各容器）',100,300,10,150,'g')
],{
 len:360,pace:32,start:210,trace:true,axes:['時刻','Aの温度上昇'],
 presets:[['直列で比較',{p:0},240],['並列で比較',{p:1},240],['同じ抵抗',{b:6,a:6},240]],
 formula:'P = I²R = V²/R　　Q = Pt = mcΔT',
 note:'初温20 ℃、水の比熱は4.2 J/(g·K)。抵抗値は温度に依存せず、供給した熱はすべて水へ移ります。2つの容器は熱的に独立です。',
 quiz:['同じ電池に並列につないだ異なる2つの抵抗器で、大きな電力を消費するのは？','抵抗の小さい方','抵抗の大きい方','並列は電圧が等しく、P = V²/R です。'],
 task:['抵抗Aにより水が温まった分の温度上昇を求めよう。',2,'電力に秒数を掛けて、質量と比熱4.2の積で割ります。'],
 run({a,b,p,m,U},t){
   const I=U/(a+b),power=x=>p?U*U/x:I*I*x,A=power(a),B=power(b),cap=4.2*m;
   return {v:[['電力A',A,'W',3],['電力B',B,'W',3],['Aの温度上昇',A*t/cap,'K',3],['Bの温度上昇',B*t/cap,'K',3]],
    status:a===b?'抵抗値が同じなら、2つの温度上昇は同じです。':p?'並列では電圧が等しいため、小さい抵抗の方がより速く温まります。':'直列では電流が等しいため、大きい抵抗の方がより速く温まります。',
    draw(d){
      const z=d.chart(571,119,274,246,0,360,0,1.1*max(A,B)*360/cap,'時刻 (s)','温度上昇 (K)',{ny:3});
      if(p){d.path([[49,214],[49,57],[341,57],[341,214],[49,214]],wire,3);d.line(141,57,141,214,wire,3);cell(d,49,130)}
      else{d.path([[51,165],[51,71],[440,71],[440,165],[51,165]],wire,3);cell(d,51,119)}
      for(const [i,q,col] of [[0,A,hot],[1,B,blue]]){
        const x=141+200*i,w=q*t/cap;
        res(d,x,p?135:165,79,(i?'B  ':'A  ')+(i?b:a)+' Ω',col,!!p);
        const y=287;d.rect(x-72,y-37,144,145,dark,wire,2);
        d.rect(x-70,y,140,106,'#1b5680');d.fade(.75*w/(max(A,B)*360/cap),()=>d.rect(x-70,y,140,106,hot));
        d.spring(x-51,y+67,x+51,y+67,col,8,12);d.text(fmt(20+w,2)+' ℃',x,y+26,ink,18);
        d.text((i?'B':'A')+' の容器',x,434,col,18);
        const fn=x=>q*x/cap;if(d.trace)d.fade(.35,()=>z.plot(fn,col));z.plot(fn,col,3,0,t);z.point(t,w,col)
      }
    }}
 }
});
lab('E17','電圧計のつなぎ方で、抵抗の測定値が変わる？',[
 c('p','電圧計をつなぐ範囲','抵抗だけ|電流計も含む'),r('R','調べる抵抗',1,200,1,50,'Ω'),r('A','電流計の内部抵抗',0,5,.1,1,'Ω'),r('V','電圧計の内部抵抗',100,5000,100,500,'Ω'),volts
],{
 trace:true,vec:true,axes:['調べる抵抗','測定抵抗'],
 presets:[['小さい抵抗',{R:5,A:1,V:500}],['大きい抵抗',{R:180,A:1,V:500}],['計器の影響を軽く',{A:0,V:5000}]],
 formula:'抵抗だけを測ると R測 = RRᵥ/(R+Rᵥ)　　電流計を含めると R測 = R+Rₐ',
 note:'電源の内部抵抗は無視します。抵抗だけに電圧計をつなぐ場合、電流計は分岐前の電流を読みます。電流計を含む場合は電流計での電圧降下も読みます。',
 quiz:['電圧計を抵抗だけにつなぎ、分岐前の電流で割ると、求めた抵抗は？','本来より小さい','本来より大きい','電圧計にも電流が流れるため、測った電流は抵抗だけを流れる電流より大きくなります。'],
 task:['測定電圧を測定電流で割った抵抗値を求めよう。',2,'mA を A に換算してから計算します。'],
 run({p,R,A,V,U}){
   const Z=p?R+A:V*R/(V+R),I=U/(p?Z:A+Z),v=I*Z,j=v/V;
   return {v:[['電圧計',v,'V',4],['電流計',I*1000,'mA',3],['測定抵抗',Z,'Ω',3],['相対誤差',100*(Z/R-1),'%',2]],
    extra:[['電圧計への電流',1000*j,'mA'],['電流計の電圧降下',I*A,'V']],
    status:p?'電流計内部での電圧降下 '+fmt(I*A,3)+' V も含みます。':'電圧計へ '+fmt(j*1000,2)+' mA 流れます。電流計が抵抗分より大きく読みます。',
    draw(d){
      const x=p?99:257;d.path([[60,177],[488,177],[488,377],[60,377],[60,177]],wire,3);cell(d,60,289,true);
      d.path([[x,177],[x,77],[465,77],[465,177]],green,3);d.circle(x,177,6,green);d.circle(465,177,6,green);
      meter(d,170,177,'A',blue,28);res(d,357,177,96,R+' Ω');meter(d,361,77,'V',green,27);
      d.text('内部 '+fmt(A)+' Ω',170,230,blue,17);d.text(V+' Ω',357,31,green,17);
      d.vec(x+19,77,306,77,green);d.vec(192,177,286,177,blue);
      if(d.trace){
        d.bar(124,280,318,9,j/.12,'電圧計へ流れる電流',green,fmt(j*1000,2)+' mA');
        d.bar(124,338,318,9,I*A/12,'電流計の電圧降下',blue,fmt(I*A,3)+' V')
      }
      const k=max(Z,R);d.text('抵抗の測定値',701,77,ink,22);d.bar(566,170,285,29,R/k,'本来',muted,R+' Ω');d.bar(566,264,285,29,Z/k,'測定',gold,fmt(Z,2)+' Ω');
      d.text((Z>=R?'+':'')+fmt(Z-R,3)+' Ω',704,359,Z>=R?hot:blue,26);d.bar(84,443,377,13,U/12,'電源電圧　0〜12 V',green,U+' V')
    }}
 }
});
lab('E18','端子電圧の傾きから電池の内部抵抗を探ろう',[
 r('E','起電力',1,6,.1,3,'V'),r('r','内部抵抗',.1,3,.1,1,'Ω'),r('R','負荷抵抗',1,25,.5,5,'Ω'),c('p','スイッチ','閉じる|開く'),
 action('測定点を残す',(s,u)=>{u.data.obs.push(s.p?0:s.E/(s.R+s.r));u.data.obs=u.data.obs.slice(-60)})
],{
 trace:true,vec:true,axes:['電流','端子電圧'],init:(s,u)=>u.data.obs=[],
 adjust(s,key,u,old){if(old&&(s.E!==old.E||s.r!==old.r))u.data.obs=[]},
 presets:[['負荷が小さい',{p:0,R:2}],['負荷が大きい',{p:0,R:12}],['開放電圧',{p:1}]],
 formula:'I = E/(R + r)　　V = E − rI　　r = −ΔV/ΔI',
 note:'理想起電力と直列の内部抵抗で電池を表します。電圧計の内部抵抗は無限大、電流計は0です。補助線を消してから負荷抵抗を変え、測定点を残してください。',
 quiz:['外部負荷を外し、流れる電流がゼロのとき、端子電圧は？','起電力と等しい','0 V','内部抵抗による電圧降下がなくなります。'],
 task:['起電力と負荷をつないだときの測定値から内部抵抗を求めよう。',3,'起電力と端子電圧の差を電流で割るか、V–I 直線の傾きの符号を反転します。'],
 run({E,r,R,p},t,u){
   const I=p?0:E/(R+r),U=E-r*I;
   return {v:[['電流',I,'A',4],['端子電圧',U,'V',4],['内部の電圧降下',r*I,'V',4],['傾きの大きさ',r,'Ω']],
    status:p?'電流がゼロで、縦軸の切片が起電力です。':'電流が増すと内部抵抗での電圧降下が増え、電池の端子電圧が下がります。',
    draw(d){
      d.rect(42,119,137,239,'#294259',steel);d.path([[103,72],[103,392],[415,392],[415,72],[341,72]],wire,3);d.line(103,72,293,72,wire,3);
      cell(d,103,192);res(d,103,287,54,'r',hot,true);d.text('電池',103,149);switchAt(d,317,72,!p);
      meter(d,218,72,'A',blue);res(d,415,241,100,'',gold,true);d.text('R',450,241,gold);
      d.line(214,107,214,392,green,2.7);d.line(103,107,214,107,green,2.7);meter(d,214,241,'V',green);
      d.text('端子',211,152,green,16);if(!p)d.vec(394,392,306,392,blue,3);
      const z=d.chart(542,102,299,273,0,E/(1+r)*1.12,0,E*1.12,'電流 (A)','端子電圧 (V)');
      if(d.trace)z.plot(q=>E-r*q,green);for(let j of u.data.obs)z.point(j,E-r*j,wire,5);z.mark(I,U);
      d.text('測定 '+u.data.obs.length+' 点',688,450,muted,17)
    }}
 }
});
function slideWire(d,u,x,L=100){
 const X=95+7.1*x,S=95+7.1*L;
 d.line(95,335,S,335,gold,6);d.ruler(95,366,S,366,L,2,'cm',0,muted,5);
 d.arrow(X,296,X,333,ink,3);d.handle(X,320,(i,j)=>u.set({x:(i-95)/7.1}),26);
 d.zone(92,328,S-88,75,(i,j)=>u.set({x:(i-95)/7.1}));
 d.dim(95,428,X,428,'',blue);d.dim(X,428,S,428,'',hot);
 d.text('左 '+fmt(x,1)+' cm',260,460,blue,17);d.text('右 '+fmt(L-x,1)+' cm',643,460,hot,17);
 return X
}
const slide=r('x','左端からの長さ',0,100,.1,48,'cm');
lab('E19','検流計がゼロになる長さから、未知抵抗を求めよう',[
 r('R','標準抵抗',2,30,.5,10,'Ω'),c('j','未知の抵抗','試料A|試料B|試料C',1),slide,
 action('つり合う位置',(s,u)=>{const X=[4,15,24][s.j];u.set({x:100*X/(X+s.R)})})
],{
 vec:true,trace:true,hint:'抵抗線上の接点をドラッグ',axes:['左端からの長さ','検流計'],
 presets:[['左へ',{x:20}],['右へ',{x:85}],['試料Bで平衡',{j:1,R:10,x:60}]],
 formula:'平衡時 X/R = ℓ/(100 − ℓ)　　X = Rℓ/(100 − ℓ)',
 note:'左に未知抵抗、右に標準抵抗を置きます。均一な抵抗線は全長100 cm、全抵抗10 Ω。電源は3 V、検流計の内部抵抗は100 Ωです。線上の端点では有限な抵抗を推定できません。',
 quiz:['未知抵抗と標準抵抗が等しいとき、平衡するのは？','50 cm','25 cm','上の抵抗比も下の抵抗線の比も1です。'],
 task:['この位置で平衡すると仮定し、未知抵抗を求めよう。',2,'左の長さと右の長さの比に標準抵抗を掛けます。'],
 run({R,j,x}){
   const X=[4,15,24][j],a=x/100,D=3*(a-X/(X+R)),I=D*1000/(100+X*R/(X+R)+10*a*(1-a));
   return {v:[['検流計',I,'mA',4],['開放時の電位差',D,'V',4],['平衡と仮定した抵抗',x<100&&x>0?R*x/(100-x):'—','Ω'],['右側の長さ',100-x,'cm']],
    status:abs(I)<.016?'ほぼ平衡です。長さの比を使って未知抵抗を読みましょう。':I>0?'検流計は正に振れています。接点を左に動かしましょう。':'検流計は負に振れています。接点を右に動かしましょう。',
    draw(d,u){
      const X=slideWire(d,u,x);
      d.path([[95,335],[95,88],[805,88],[805,335]],wire,2.7);d.path([[95,335],[41,335],[41,29],[858,29],[858,335],[805,335]],wire,2.7);d.local(450,29,-PI/2,()=>{d.rect(-13,-20,26,40,base);d.line(-19,-9,19,-9,wire,3);d.line(-9,9,9,9,wire,5)});
      d.path([[450,88],[450,287],[X,287],[X,300]],green,3);d.circle(450,88,6,wire);
      res(d,245,88,98,'未知 X',blue);res(d,653,88,98,R+' Ω',hot);meter(d,450,179,'G');
      d.gauge(677,234,105,(I+30)/60,'検流計','mA',gold,-30,30);
      if(d.trace){
        d.arrow(373,148,373,218,muted,2,9);d.text('下向きを正',301,184,muted,16);
        d.line(95,346,X,346,blue,4);d.line(X,346,805,346,hot,4);
      }
      d.vec(402,184,402,184+I*2.5,green);
      d.scaleText('3 V',510,47,ink,16);d.text('接点',clamp(X,150,799),305,wire,16)
    }}
 }
});
lab('E20','電流を流さずに起電力を比較できる？',[
 c('p','測る電池','標準電池|未知電池'),r('e','未知電池の起電力',.5,1.8,.05,1.45,'V'),r('U','抵抗線の両端電圧',2,3.5,.1,2.5,'V'),slide,
 action('平衡点まで動かす',(s,u)=>u.set({x:100*(s.p?s.e:1)/s.U})),
 action('この長さを記憶',(s,u)=>{if(abs(s.x*s.U/100-(s.p?s.e:1))>.002){u.toast('先に検流計をゼロに近づけてください。');return}u.data.memory[s.p]=s.x;u.toast('平衡長を記憶しました。')})
],{
 trace:true,hint:'抵抗線上の接点をドラッグ',init:(s,u)=>u.data.memory=[],
 adjust(s,k,u,old){if(old&&(s.U!==old.U||s.e!==old.e))u.data.memory=[]},
 presets:[['標準で平衡',{p:0,x:40,U:2.5}],['未知で平衡',{p:1,e:1.45,x:58,U:2.5}]],
 formula:'電位勾配 k = V線/100 cm　　平衡 E = kℓ　　E未知/E標準 = ℓ未知/ℓ標準',
 note:'標準電池の起電力は1.00 V。抵抗線に安定した電圧を印加します。検流計は電流の符号が分かるよう電位差に比例した相対目盛で表示します。両端電圧または未知電池を変えると記憶した長さを取り消します。',
 quiz:['同じ電位勾配で平衡長が標準の1.5倍なら、未知の起電力は？','標準の1.5倍','標準の2/3倍','平衡長と起電力は比例するからです。'],
 task:['現在の抵抗線の左端と接点との電位差を求めよう。',0,'全体の電圧に全長100 cmに対する長さの割合を掛けます。'],
 run({p,e,U,x},t,u){
   const B=p?e:1,V=U*x/100,D=B-V,[a,b]=u.data.memory;
   return {v:[['接点までの電圧',V,'V',4],['電位差のずれ',D,'V',4],['電位勾配',U/100,'V/cm',4],['記憶した長さからの推定',a&&b?b/a:'未測定','V',3]],
    status:a&&b?'標準の '+fmt(a,1)+' cm と未知の '+fmt(b,1)+' cm の比から、未知電池は約 '+fmt(b/a,3)+' V と求まります。':abs(D)<.002?'ほぼ平衡です。この長さを記憶してから、もう一方の電池に切り替えましょう。':'検流計をゼロに合わせます。標準と未知の2つの平衡長を記憶すると起電力の比が分かります。',
    draw(d,u){
      const X=slideWire(d,u,x);d.path([[95,335],[95,53],[805,53],[805,335]],wire,3);
      d.line(95,294,95,335,wire,3);d.path([[95,165],[251,165],[251,292],[X,292],[X,298]],green,3);
      d.local(463,53,-PI/2,()=>cell(d,0,0,true));d.text('駆動電圧 '+fmt(U)+' V',632,29,wire,17);
      d.local(172,165,-PI/2,()=>cell(d,0,0,true));d.text(p?'未知電池':'標準 1.00 V',173,113,gold,18);meter(d,251,237,'G');
      d.gauge(479,240,104,clamp(.5+D/4),'検流計','',gold,-2,2);
      d.text('記憶した長さ',696,130,ink,18);d.text('標準 '+(a?a+' cm':'未測定'),696,185,blue,17);d.text('未知 '+(b?b+' cm':'未測定'),696,231,hot,17);
      if(d.trace){
        for(const [L,col] of [[a,blue],[b,hot]])if(L)d.dash(95+7.1*L,296,95+7.1*L,385,col);
        for(const [value,y,col] of [[1,85,blue],[e,105,hot]]){
          d.rect(310,y,238,8,steel);d.rect(310,y,238*value/U,8,col);
          d.text(y===85?'標準':'未知',295,y+4,col,15,'right')
        }
        d.text('電圧の比を長さで比較',708,89,muted,15)
      }
    }}
 }
});

lab('E21','方位磁針は、地磁気と電流のどちらを向く？',[
 r('I','電流（手前向きが正）',-10,10,.5,4,'A'),r('D','導線からの距離',1,9,.1,4,'cm'),r('a','位置の方位角',-180,180,1,-90,'°'),r('B','地磁気の水平成分',0,45,1,30,'µT'),
 action('電流を逆にする',(s,u)=>u.set({I:-s.I}))
],{
 vec:true,trace:true,hint:'方位磁針をつかんで導線の周りを移動',
 presets:[['電流なし',{I:0,B:30}],['地磁気なし',{I:4,B:0}],['合成磁場',{I:4,a:-90,B:30}]],
 formula:'B電流 = μ₀I/(2πr)　　B合成 = B電流 + B地球（ベクトル和）',
 note:'真上から見て北が上・東が右です。角度は東から反時計回り、磁針の偏角は北から東へ正とします。導線は鉛直で長いとし、地磁気は水平成分のみです。',
 quiz:['地磁気を切って電流を反転すると、磁針のN極は？','反対を向く','同じ向きのまま','直線電流がつくる磁場の回り方が反対になります。'],
 task:['直線電流がつくる磁場の大きさを µT で求めよう。μ₀ ≈ 4π×10⁻⁷ H/m。',0,'距離を m に直し、電流の絶対値を使います。'],
 run({I,D,a,B},t){
   const A=a*rad,b=20*I/D,x=-b*sin(A),y=b*cos(A)+B,h=hypot(x,y),angle=h<1e-8?null:atan2(x,y);
   return {v:[['電流の磁場',abs(b),'µT'],['合成磁場',h,'µT'],['北からの偏角',angle==null?'不定':angle/rad,'°']],
    status:angle==null?'合成磁場はゼロです。方位は定まりません。':'赤い針先がN極です。電流による接線方向の磁場と北向きの地磁気の合成を向きます。',
    draw(d,u){
      const X=239+18*D*cos(A),Y=238-18*D*sin(A);
      if(d.trace&&I)for(let R of [48,100,154]){
        d.circle(239,238,R,null,steel,1.5);d.arrow(239+R,238+11*Math.sign(I),239+R,238-11*Math.sign(I),blue,2.5)
      }
      symbol(d,239,238,I,gold,14);d.text('北',239,23,ink,17);d.text('東',461,237,ink,17);
      d.circle(X,Y,34,dark,wire,2);if(angle!=null)d.local(X,Y,angle,()=>{
        d.poly([[-8,1],[0,-31],[8,1]],hot);d.poly([[-8,1],[0,31],[8,1]],wire)
      });
      d.handle(X,Y,(i,j)=>u.set({D:hypot(i-239,j-238)/18,a:atan2(238-j,i-239)/rad}),44);
      d.zone(43,55,388,360,(i,j)=>u.set({D:hypot(i-239,j-238)/18,a:atan2(238-j,i-239)/rad}));
      const k=136/max(1,B+abs(b)),cx=680,cy=257;
      d.text('磁場の合成',cx,55,ink,22);d.dash(515,cy,854,cy);d.dash(cx,91,cx,408);
      d.vec(cx,cy,cx,cy-B*k,green,4);d.vec(cx,cy-B*k,cx+x*k,cy-y*k,blue,4);d.arrow(cx,cy,cx+x*k,cy-y*k,hot,4);
      d.text('地磁気',565,437,green,18);d.text('電流',687,437,blue,18);d.text('合成',804,437,hot,18)
    }}
 }
});
lab('E22','磁場と平行な導線にも力は働く？',[
 r('B','磁束密度',.05,.6,.05,.25,'T'),r('I','導線の電流',-5,5,.25,2,'A'),r('l','磁場中の長さ',2,20,1,10,'cm'),r('a','磁場に対する導線の角度',0,180,1,90,'°'),
 action('電流を反転',(s,u)=>u.set({I:-s.I}))
],{
 vec:true,trace:true,hint:'導線の端をドラッグして角度を調整',axes:['電流の垂直成分','下向きの力'],
 presets:[['平行',{a:0}],['直角',{a:90}],['斜め',{a:35}]],
 formula:'F = BIℓ sinθ　　天びんの増分 Δm = F下/g',
 note:'左は水平面を上から見た図。右向きの一様磁場です。導線だけが天びんに載り、磁石は別に固定します。導線の正の電流が紙面上方なら、力は紙面の奥、つまり下向きです。もとの質量は100 gです。',
 quiz:['磁場の向きだけを逆にしたとき、力は？','逆向き','変わらない','電流と磁場の外積で決まるからです。'],
 task:['天びんの質量表示がもとから何 g 変化するか、増加を正として求めよう。',2,'下向きの電磁力を g = 9.8 m/s² で割り、kg を g に換算します。'],
 run({B,I,l,a}){
   const F=B*I*l*.01*sin(a*rad),delta=1000*F/g,A=a*rad;
   return {v:[['電流の垂直成分',I*sin(A),'A'],['下向きの力',1000*F,'mN'],['読みの増減',delta,'g'],['天びん',100+delta,'g']],
    status:abs(F)<1e-9?'電流がゼロか、磁場と平行です。電流による力はゼロです。':F>0?'導線を下に押す力が働き、天びんの読みが増えます。':'導線は上向きの力を受け、天びんの読みが減ります。',
    draw(d,u){
      d.rect(40,89,53,291,hot);d.rect(437,89,53,291,blue);d.text('N',66,232,dark,23);d.text('S',464,232,dark,23);
      if(d.trace)for(let j=0;j<6;j++)d.arrow(104,105+52*j,427,105+52*j,blue,1.8);
      const P=h=>[264+h*cos(A),235-h*sin(A)],D=55+4*l;
      d.line(...P(-D),...P(D),wire,11);if(I)d.arrow(...P(-D*.85*Math.sign(I)),...P(D*.85*Math.sign(I)),gold,5);
      d.handle(...P(D),(i,j)=>u.set({a:atan2(max(0,235-j),i-264)/rad}));symbol(d,264,235,abs(F)<1e-9?0:-F,green,16);
      d.text('導線を上から見る',265,41);d.text('磁場 B',274,426,blue);
      d.text('天びんを横から見る',694,54);d.rect(548,312,299,90,steel,wire);d.rect(579,328,234,58,dark);
      d.text(fmt(100+delta,2)+' g',696,357,green,29);
      d.line(573,303,827,303,wire,9);d.line(695,300,695,220,steel,9);d.circle(695,213,18,gold,wire);
      d.vec(695,212,695,212+clamp(F*960,-116,77),hot,5);
      d.text('基準 100 g',693,445,muted,18)
    }}
 }
});
function pendPlate(s){
  const key=[s.slit,s.B,s.a].join();
  if(brakes.has(key))return brakes.get(key);
  let q=s.a*rad,w=0;const dt=.004,arr=[];
  for(let j=0;j<=2500;j++){
    const a=exp(-((q/.32)**4)),brake=-5.8*s.B*s.B*(s.slit?.095:1)*a*w;
    arr.push({q,w,a,brake});w+=dt*(-16*sin(q)-.09*w+brake);q+=w*dt;
  }
  if(brakes.size>6)brakes.clear();brakes.set(key,arr);return arr
}
const brakes=new Map();
lab('E23','切れ込みを入れた金属板はなぜ止まりにくい？',[
 c('slit','金属板','切れ込みなし|切れ込みあり'),r('B','磁場の強さ',0,1,.05,.8,'相対値'),r('a','振り出す角度',15,55,1,38,'°')
],{
 len:10,start:1.12,pace:.7,yaw:-.61,pitch:.19,vec:true,trace:true,
 presets:[['無垢の板',{slit:0,B:.8}],['切れ込み入り',{slit:1,B:.8}],['磁場なし',{B:0}]],
 formula:'磁気制動のモーメント ≈ −k(θ) B²ω　　失う力学的エネルギーはジュール熱になる。',
 note:'板を剛体振り子として数値積分し、磁極間で働く制動を速度に比例する近似で表します。切れ込み時は制動係数を0.095倍とした比較例です。渦電流の経路は模式図で、実測の材質定数ではありません。',
 quiz:['同じ板で、N極とS極を入れ替えると制動の向きは？','やはり運動を妨げる','運動を助ける','電流と磁場の向きがともに逆になり、制動の向きは変わりません。'],
 task:['グラフから現在の角度の絶対値を求めよう。',3,'振れの左右の符号を取って角度の大きさを読みます。'],
 run(s,t){
   const samples=pendPlate(s),o=samples[round(t/.004)],Q=o.q,w=o.w;
   return {v:[['振れ角',Q/rad,'°'],['角速度',w,'rad/s'],['制動の大きさ',abs(o.brake),'相対値'],['振れの大きさ',abs(Q/rad),'°']],
    status:s.B===0?'磁場を切ると、機械的な弱い減衰だけが残ります。':s.slit?'切れ込みが大きな渦電流の経路を分断するため、振れが長く残ります。':'磁極間を通るときに渦電流が流れ、運動と反対向きの力が働きます。',
    draw(d){
      const v=d.view(263,101,135),P=(x,y,z=0)=>[x*cos(Q)+y*sin(Q),x*sin(Q)-y*cos(Q),z];
      v.box([-.39,-2.02,-.67],[.39,-1.1,-.37],blue,.86);
      v.line([0,0,-.3],[0,0,.28],wire,7);v.line(P(0,0),P(0,1.14),wire,9);
      v.poly([P(-.56,1),P(.56,1),P(.56,1.29),P(-.56,1.29)],gold,wire);
      const n=s.slit?6:1;
      for(let i=0;i<n;i++){
        const a=-.56+i*1.12/n,b=a+1.12/n-(n>1?.045:0);
        v.poly([P(a,1.285),P(b,1.285),P(b,2.08),P(a,2.08)],gold,wire,1);
        if(d.trace&&s.B*abs(w)*o.a>.015){
          const loop=seq(26,j=>P((a+b)/2+.37*(b-a)*cos(tau*j/25),1.68+.28*sin(tau*j/25),.02));
          v.path(loop,hot,2.8)
        }
      }
      v.box([-.39,-2.02,.37],[.39,-1.1,.67],hot,.34);
      v.label('N',[0,-1.48,.68],ink,21);
      if(d.vectors)v.arrow(P(0,1.4,.75),P(clamp(.14*o.brake,-.94,.94),1.4,.75),green,5);
      const z=d.chart(546,113,303,243,0,10,-s.a,s.a,'時刻 (s)','振れ角 (°)',{nx:5});
      const vals=q=>samples[round(q/.004)].q/rad;if(d.trace)d.fade(.4,()=>z.plot(vals,gold,2));z.plot(vals,gold,3,0,t,260);z.mark(t,Q/rad);
      d.text('制動力',225,425,green);d.text('渦電流の経路',378,425,hot)
    }}
 }
});
lab('E24','コイル全体が磁場の中にある間、電流は流れる？',[
 r('B','磁束密度（手前が正）',-.6,.6,.05,.3,'T'),r('v','右向きの速さ',.2,1.2,.1,.6,'m/s'),r('w','コイルの横幅',10,30,1,20,'cm'),r('R','回路の抵抗',.5,5,.5,2,'Ω')
],{
 len:s=>(1+s.w*.01)/s.v,start:.49,pace:.42,vec:true,trace:true,
 presets:[['進入中',{},s=>(.2+s.w*.005)/s.v],['全体が磁場内',{},s=>.5/s.v],['退出中',{},s=>(.8+s.w*.005)/s.v],['通過させる',{}]],
 formula:'Φ = Bhℓ重なり　　V = −dΦ/dt　　I = V/R',
 note:'1巻き、高さ20 cm。磁場領域の幅は60 cmで、境界は理想的に鋭く、自己誘導は無視します。手前向きの磁束、反時計回りの電流が正。境界の瞬間は進行後の値です。左上の棒は進入中の電流の大きさを固定した縮尺で示し、導線上の矢印は太さを強調しています。',
 quiz:['一定速度で動くコイルが一様磁場に完全に入った後は？','電流はゼロ','同じ向きに流れ続ける','磁束がゼロでなくても、一定なら誘導起電力はゼロです。'],
 task:['進入中の電流の大きさを求めよう。コイルの高さは20 cm。',3,'|B|hv/R に h = 0.20 m を入れます。'],
 run({B,v,w,R},t){
   const W=w*.01,r=q=>q*v-.2,l=q=>r(q)-W,L=q=>max(0,min(.6,r(q))-max(0,l(q))),N=q=>B*.2*L(q),Em=q=>-B*.2*v*(Number(r(q)>=0&&r(q)<.6)-Number(l(q)>=0&&l(q)<.6)),I=Em(t)/R;
   return {v:[['磁束',1000*N(t),'mWb',2],['誘導起電力',1000*Em(t),'mV'],['電流',1000*I,'mA'],['進入電流の大きさ',200*abs(B)*v/R,'mA']],
    status:!B?'磁場がないので、移動しても電流は生じません。':abs(I)<1e-9?'磁場に重なる面積が一定で、電流はゼロです。':'磁束の変化を妨げる'+(I>0?'反時計回り':'時計回り')+'に電流が流れます。',
    draw(d,u){
      const X=x=>317+526*x;d.rect(X(0),49,315.6,148,'#183e58',blue);
      if(B)for(let i=0;i<6;i++)for(let j=0;j<3;j++)symbol(d,X(.05+i*.1),74+48*j,B,blue,8);
      d.rect(X(l(t)),70,W*526,105,gold+'18',gold,4,1);
      const a=X(l(t)),b=X(r(t));
      const peak=200*abs(B)*v/R;
      d.bar(37,39,237,9,peak/288,'進入時の電流',hot,fmt(peak,1)+' mA');
      d.vec((a+b)/2-19,122,(a+b)/2+v*41,122,green,4);
      if(I)for(const [x,y,xx,yy] of [[a,175,b,175],[b,175,b,70],[b,70,a,70],[a,70,a,175]])
        d.arrow(mix(x,xx,.5-.2*Math.sign(I)),mix(y,yy,.5-.2*Math.sign(I)),mix(x,xx,.5+.2*Math.sign(I)),mix(y,yy,.5+.2*Math.sign(I)),hot,2.4+6*sqrt(abs(I)/.288));
      for(let i=0;i<2;i++){
        const z=d.chart(99,262+i*113,731,67,0,u.duration,-1.19,1.19,'',i?'起電力（規格化）':'磁束（規格化）　横軸は時刻 (s)',{ny:2,xt:!!i,col:i?hot:blue});
        const f=q=>B===0?0:i?Em(q)/(.2*v*abs(B)):N(q)/(.2*W*abs(B));
        if(d.trace)d.fade(.39,()=>z.plot(f,i?hot:blue,2,0,u.duration,500));z.plot(f,i?hot:blue,3,0,t,320);z.mark(t,f(t))
      }
    }}
 }
});
lab('E25','一次側の電流を保つと、二次側の電圧は？',[
 r('I','一次側の最大電流',.5,5,.5,3,'A'),r('T','増減にかける時間',.5,3,.25,1.5,'s'),r('M','相互インダクタンス',5,80,5,40,'mH'),c('p','二次側の巻き方','同じ向き|逆向き')
],{
 len:s=>2*s.T+3,start:1,pace:.7,trace:true,vec:true,
 presets:[['速く変える',{T:.5}],['ゆっくり変える',{T:3}],['一定に保つ',{},s=>s.T+1],['減少中',{},s=>1.5*s.T+2]],
 formula:'鎖交磁束 Ψ₂ = M I₁　　開放電圧 V₂ = −M dI₁/dt',
 note:'2つのコイルで磁束が結びつく理想化モデル。一次電流の波形は外部から与え、二次側は開放します。巻き方を逆にすると、同じ端子を正とした電圧の符号が反転します。',
 quiz:['一次側の電流が大きくても、一定であれば二次側の開放電圧は？','ゼロ','最大','磁束を変化させるのは電流の時間変化です。'],
 task:['電流が増加しているときの二次側電圧の大きさを求めよう。',3,'相互インダクタンスの大きさに、電流を増加時間で割った値を掛けます。'],
 run({I,T,M,p},t){
   const m=p?-M:M,F=q=>I*clamp(min(q,2*T+2-q)/T),E=q=>m*I/T*(q<T?-1:q>=T+2&&q<2*T+2?1:0);
   return {v:[['一次電流',F(t),'A'],['鎖交磁束',m*F(t),'mWb'],['二次電圧',E(t),'mV'],['増加時の電圧の大きさ',abs(m)*I/T,'mV']],
    status:E(t)===0?'電流が一定であれば二次電圧は生じません。':'変化率の大きさが同じなら、増加中と減少中で電圧の符号が逆になります。',
    draw(d,u){
      d.rect(105,95,496,43,steel,muted);winding(d,140,115,151,9,gold);winding(d,403,115,151,11,blue);
      d.text('一次コイル',216,44,gold);d.text('二次コイル',479,44,blue);
      if(F(t)>0)for(let i=-1;i<=1;i++)d.vec(202,116+13*i,202+302*F(t)/5,116+13*i,green,3);
      if(d.trace){d.path([[406,145],[406,188],[643,188]],wire,2);d.path([[550,148],[550,161],[643,161]],wire,2)}
      const H=max(10,M*I/T);d.gauge(745,163,104,(E(t)/H+1)/2,'電圧','mV',blue,-H,H);
      for(let i=0;i<2;i++){
        const col=i?blue:gold,fn=i?E:F;
        const z=d.chart(105,238+i*121,701,78,0,u.duration,i?-H:0,i?H:I,i?'時刻 (s)':'',i?'二次電圧 (mV)':'一次電流 (A)',{ny:2,xt:!!i,col});
        if(d.trace)d.fade(.34,()=>z.plot(fn,col));z.plot(fn,col,3.5,0,t,400);z.mark(t,fn(t))
      }
    }}
 }
});

const periodLC=s=>tau*sqrt(s.L*s.C/1000);
lab('E26','電荷がゼロになる瞬間、エネルギーはどこにある？',[
 r('C','電気容量',1,25,.5,10,'µF'),r('L','自己インダクタンス',5,120,5,40,'mH'),r('U','充電電圧',1,15,.5,6,'V'),
 action('コイルにつなぐ',(s,u)=>u.at(0,true))
],{
 len:s=>periodLC(s)*2,pace:s=>periodLC(s)/5,timeUnit:'ms',start:.6,continuous:true,vec:true,trace:true,
 presets:[['充電直後',{},0],['1/4周期',{},s=>periodLC(s)/4],['1/2周期',{},s=>periodLC(s)/2],['3/4周期',{},s=>.75*periodLC(s)]],
 formula:'T = 2π√(LC)　　Q = CU₀ cos ωt　　I = −dQ/dt　　Q²/(2C) + LI²/2 = 一定',
 note:'抵抗のない振動回路です。上の極板にたまる電荷を Q、そこから時計回りに流れ出す電流を正とします。グラフは各振幅を1、下の帯は全エネルギーを1として表示。充電電圧の帯は最大15 Vです。1周期を5秒に延ばしています。',
 quiz:['充電後、初めて電荷がゼロになった瞬間の電流は？','大きさが最大','ゼロ','電場のエネルギーがすべて磁場のエネルギーに移っています。'],
 task:['振動の周期を ms で求めよう。',3,'L を H、C を F に直して T を計算します。'],
 run(s,t){
   const {C,U}=s,T=periodLC(s),w=tau/T,q=cos(w*t),i=sin(w*t),E=.5*C*U*U;
   return {v:[['上の極板の電荷',C*U*q,'µC'],['時計回りの電流',w*C*U*i,'mA'],['電場のエネルギー',E*q*q,'µJ'],['周期',T,'ms',3]],
    extra:[['磁場のエネルギー',E*i*i,'µJ'],['全エネルギー',E,'µJ']],
    status:abs(q)<.005?'電荷がゼロになり、磁場に全エネルギーが移りました。':abs(i)<.005?'電流がゼロになり、電場に全エネルギーが移りました。':q*i>0?'放電中です。電場が弱まり、磁場が強まります。':'逆起電力によって電流が続き、極板に電荷がたまります。',
    draw(d,u){
      d.path([[114,214],[114,84],[355,84],[355,143]],wire,4);d.path([[355,291],[355,353],[114,353],[114,221]],wire,4);
      cap(d,114,217,119,q);d.text('C',54,162,gold);
      d.local(355,217,PI/2,()=>winding(d,-75,0,150,8,blue));d.text('L',414,217,blue);
      if(abs(i)>.01){
        const f=Math.sign(i);
        for(let j of [-1,1])d.arrow(230+45*f*j,218+j*134,230-45*f*j,218+j*134,green,5);
        for(let j=-1;j<=1;j++)d.vec(355+18*j,217-(18+3.5*U)*i,355+18*j,217+(18+3.5*U)*i,blue,4)
      }
      if(abs(q)>.08)for(let j=-2;j<=2;j++)d.vec(114+22*j,217-(4+.5*U)*q,114+22*j,217+(4+.5*U)*q,hot,2.6,6);
      d.text('電流 I',235,47,green);
      d.bar(155,312,154,9,U/15,'充電電圧',gold,fmt(U,1)+' V');
      const from=max(0,t/T-2),z=d.chart(494,86,356,236,from,from+2,-1.1,1.1,'時刻 / 周期','電荷・電流（規格化）',{ny:2});
      for(const [fn,col] of [[cos,gold],[sin,green]]){
        if(d.trace)d.fade(.34,()=>z.plot(x=>fn(tau*x),col));z.plot(x=>fn(tau*x),col,3,from,t/T);z.mark(t/T,fn(w*t),col)
      }
      d.text('電荷',735,42,gold,18);d.text('電流',823,42,green,18);
      d.bar(53,431,365,19,q*q,'電場のエネルギー',hot,fmt(E*q*q,1)+' µJ');
      d.bar(487,431,365,19,i*i,'磁場のエネルギー',blue,fmt(E*i*i,1)+' µJ')
    }}
 }
});
lab('E27','同じ電流が流れているのに、電圧の山はなぜずれる？',[
 c('p','比べる電圧','抵抗|コイル|コンデンサー|3つ同時',3),r('f','周波数',25,100,5,50,'Hz'),
 r('a','カーソル A',0,40,.1,5,'ms'),r('b','カーソル B',0,40,.1,10,'ms'),
 action('電流の山と次の山を選ぶ',(s,u)=>u.set({a:250/s.f,b:(s.p===1?1000:s.p===0?250:500)/s.f}))
],{
 len:40,timeUnit:'ms',pace:3,start:4,continuous:true,trace:true,showTicks:true,hint:'波形上の縦線をドラッグ。A から B までの時刻差を測る',
 presets:[['抵抗',{p:0,a:5,b:5,f:50},5],['コイルの進み',{p:1,a:5,b:0,f:50},5],['コンデンサーの遅れ',{p:2,a:5,b:10,f:50},5],['全波形',{p:3,f:50,a:5,b:10},5]],
 formula:'Vᴿ = RI　　Vᴸ = L dI/dt　　Vᶜ = Q/C　　カーソル間の角度 = 360° f (tᴮ − tᴬ)',
 note:'直列回路の定常正弦波。各ピークを1に規格化して比較します。電流の山をA、電圧の山をBとすると、Bの方が早いとき時間差は負で、電圧は進みます。回転矢印の上向き成分がその瞬間の値です。',
 quiz:['コンデンサーの電圧の山は、電流の山より？','1/4周期遅い','1/4周期早い','電流は電荷の時間変化率で、電荷が最大のとき電流はゼロです。'],
 task:['AからBへの時間差を、符号付きの角度に換算しよう。',1,'ms を s に直して周波数を掛け、1周期を360°に換算します。'],
 run({p,f,a,b},t){
   // 時間差を読むカーソルは0〜40 msに固定し、掃引線を同位相の位置へ送る。
   const w=tau*f*.001,q=w*t,period=1000/f;
   const sweepSpan=period*Math.floor(40/period);
   const sweep=t<=40?t:t-sweepSpan*Math.ceil((t-40)/sweepSpan);
   return {v:[['B − A',b-a,'ms',1],['時間差の角度',.36*f*(b-a),'°'],['周期',1000/f,'ms'],['1/4周期',250/f,'ms']],
    status:['抵抗の電圧は電流と同位相です。','コイルの電圧は電流より90°進みます。','コンデンサーの電圧は電流より90°遅れます。','電流は白い破線。コイルとコンデンサーの電圧は互いに逆位相です。'][p],
    draw(d,u){
      const z=d.chart(64,104,507,251,0,40,-1.25,1.25,'時刻 (ms)','',{nx:8,ny:2}),x=740,y=226;
      const phases=[0,PI/2,-PI/2],cols=[gold,blue,hot];
      d.circle(x,y,108,null,steel,2);d.dash(x-132,y,x+132,y);d.dash(x,y-139,x,y+139);
      d.text('回転ベクトル',x,45);
      for(let j of [0,1,2])if(p===j||p===3){
        const A=phases[j],col=cols[j],h=q+A;
        z.plot(t=>sin(w*t+A),col,3,0,40,400);z.point(sweep,sin(h),col,6);
        d.arrow(x,y,x+108*cos(h),y-108*sin(h),col,4.5);
        if(d.trace)d.dash(x+108*cos(h),y-108*sin(h),x,y-108*sin(h),col)
      }
      d.dashed(()=>z.plot(t=>sin(t*w),ink,2.3,0,40,450));
      d.dashed(()=>d.arrow(x,y,x+93*cos(q),y-93*sin(q),ink,2.3));
      d.dash(z.X(sweep),104,z.X(sweep),355,green,2);
      for(const [id,v,col] of [['a',a,gold],['b',b,cyan]]){
        const X=z.X(v),Y=id==='a'?37:78;
        d.line(X,Y,X,355,col,1.8);d.circle(X,Y,17,base,col);d.text(id.toUpperCase(),X,Y,col,19);
        d.handle(X,Y,i=>u.set({[id]:i/507*40-64/507*40}),19)
      }
      ['電流','抵抗','コイル','コンデンサー'].forEach((k,i)=>d.text(k,132+205*i,446,[ink,...cols][i],20));
    }}
 }
});
lab('E28','同じ電力を送るとき、電圧を倍にすると送電線の発熱は？',[
 r('P','送電端の電力',10,120,5,60,'kW'),r('R','線路の往復抵抗',.1,3,.1,2,'Ω'),r('U','送電電圧',1,8,.25,2,'kV')
],{
 axes:['電流の2乗','線路での損失'],vec:true,
 presets:[['1 kV',{U:1}],['2 kV',{U:2}],['4 kV',{U:4}],['8 kV',{U:8}]],
 formula:'P = UI　　P損失 = I²R　　U受 = U − IR　　η = P受/P',
 note:'力率1の単相交流の実効値で比較します。変圧器は理想的、線路は純抵抗。変圧器や負荷を調整して送電端の有効電力を一定にします。発熱の棒は1 kV時との比です。',
 quiz:['同じ電力を4倍の電圧で送ると、抵抗で失われる電力は？','1/16','1/4','電流は1/4になり、損失は電流の2乗に比例します。'],
 task:['線路で発生する熱の仕事率を W で求めよう。',1,'kW を kV で割ると A が求まります。電流を2乗して往復抵抗を掛けます。'],
 run({P,R,U}){
   const I=P/U,loss=I*I*R,eta=1-loss/(1000*P);
   return {v:[['送電電流',I,'A'],['線路での損失',loss,'W'],['届く電力',P*eta,'kW',3],['送電効率',100*eta,'%',3]],extra:[['受電端の電圧',1000*U-R*I,'V'],['電流の2乗',I*I,'A²']],
    status:'電圧を1 kVから'+fmt(U)+' kVにすると、発熱はもとの'+fmt(100/U**2,2)+' %です。',
    draw(d){
      for(const x of [142,759]){
        d.rect(x-66,80,132,164,base,steel,3,9);
        for(const j of [-1,1])d.local(x+22*j,162,PI/2,()=>winding(d,-56,0,112,j*(x===142?-1:1)===1?5:4+round(U*1.8),j===-1?gold:blue));
      }
      d.text('昇圧',142,48);d.text('降圧',759,48);
      for(const y of [109,212]){
        d.line(208,y,693,y,wire,3);d.fade(1/U**2,()=>d.line(223,y,676,y,hot,14));
        res(d,451,y,124,'',hot);
        let dir=y<150?1:-1;d.vec(296-36*dir,y,296+36*dir,y,green,2+6/U);
      }
      d.text('往復 '+fmt(R)+' Ω',452,155,hot);
      d.text(fmt(U)+' kV   /   '+fmt(I)+' A',453,57,green);
      d.text('矢印は交流のある瞬間の電流',452,258,muted,17);
      d.bar(77,319,750,22,1/(U*U),'発熱（1 kV 時が最大）',hot,fmt(loss,1)+' W');
      d.rect(77,406,750,26,hot);d.rect(77,406,750*eta,26,green);
      d.text('届く電力',77,384,green,19,'left');d.text('線路損失',827,384,hot,19,'right');
      d.text('全体が送電端の電力 '+fmt(P)+' kW',452,459,muted,17)
    }}
 }
});
lab('E29','電子の細かな動きと、電流をつくる動きは同じ？',[
 r('E','導線内の電場',-2,2,.1,.8,'V/m'),r('S','断面積',.1,3,.1,1,'mm²'),r('n','自由電子密度',1,9,.5,8,'×10²⁸ /m³'),c('p','運動の表示','両方|平均だけ|不規則だけ'),
 action('電場を反転',(s,u)=>u.set({E:-s.E},0,true))
],{
 len:8,continuous:true,pace:.7,start:2,trace:true,vec:true,
 presets:[['電場なし',{E:0,p:0}],['平均を追う',{p:1,E:.8}],['電場を反転',{p:0,E:-.8}]],
 formula:'v電子 = −μE　　I = −neSv電子',
 note:'電子の移動度を 0.004 m²/(V·s) とした模型です。周期境界で端から出た電子は反対側に戻ります。不規則運動は逆位相の組で模式化し、実際の速さの比は再現しません。「不規則だけ」は平均移動を引いた表示で、メーターは元の電流です。',
 quiz:['電場を強くすると、電場と同じ向きに増すのは？','電流','電子の平均速度','負の電荷の移動と、正の電荷で定義した電流の向きは逆です。'],
 task:['右向きを正とした電流を求めよう。電気素量 1.602×10⁻¹⁹ C。',1,'密度と断面積を SI 単位で表し、電子の平均速度に −neS を掛けます。'],
 run({n,S,E,p},t){
   const v=-4*E,I=-n*1e28*charge*S*1e-6*v*.001,H=70+34*S;
   return {v:[['電子の平均速度',v,'mm/s'],['電流',I,'A',3],['平均変位',v*t,'mm']],
    status:!E?'不規則に動いても、平均の移動がないので電流はゼロです。':'平均すると電子は'+(E>0?'左':'右')+'向き、電流は'+(E>0?'右':'左')+'向きです。',
    draw(d){
      d.text('電場 E',105,63,gold);d.vec(450-93*E,63,450+93*E,63,gold,4);
      d.rect(42,222-H/2,816,H,base,steel,4,12);
      const rnd=random(37);
      d.clip(44,224-H/2,812,H-4,()=>{
        for(let j=0;j<round(5*n+4);j++){
          const x=rnd()*816,y=222+(rnd()-.5)*(H-47),a=rnd()*tau,b=rnd()*tau;
          for(const k of [-1,1]){
            const X=q=>42+(((816+x+(p===2?0:v*q*10)+(p===1?0:k*20*sin(a+13*q+sin(b+17*q))))%816+816)%816);
            const Y=q=>y+k*(p===1?5:15*cos(b+13*q+sin(a+23*q)));
            if(d.trace&&j<5){
              const q=seq(19,i=>max(0,t-.32+.32*i/18));q.slice(1).forEach((e,i)=>{if(abs(X(e)-X(q[i]))<90)d.line(X(e),Y(e),X(q[i]),Y(q[i]),steel,1.5)})
            }
            mark(d,X(t),Y(t),-1,j===0?gold:blue,6.7)
          }
        }
      });
      d.vec(450-23*v,353,450+23*v,353,blue,4);d.text('電子の平均',105,353,blue,18);
      d.vec(450+23*v,418,450-23*v,418,green,4);d.text('電流 I',105,418,green);
      if(!E)d.text('平均はゼロ',453,389,muted)
    }}
 }
});

lab('E30','粒子がない場所が、なぜ正の電荷のように動く？',[
 c('p','半導体','真性|n型（ドナー）|p型（アクセプター）',2),c('dir','電場の向き','左|なし|右',2),r('U','電場の強さ',.5,2,.25,1,'相対値'),
 action('電場を反転',(s,u)=>u.set({dir:2-s.dir},0,true))
],{
 len:8,continuous:true,pace:.7,start:1.5,vec:true,trace:true,
 presets:[['余った電子',{p:1,dir:2}],['正孔を追う',{p:2,dir:2}],['ドリフトなし',{dir:1}]],
 formula:'電流密度 J = e(nμₙ + pμₚ)E　　電子の移動と正孔の移動は逆向き',
 note:'上は伝導電子、下は価電子の席を並べた模式図です。上下は別々の拡大図で、互いの位置に対応はありません。キャリア数は説明用で、少数キャリアや熱運動は省略しています。正孔の変位は格子の間隔が1の相対値です。',
 quiz:['正孔が右隣の席へ移るとき、席を埋める電子は？','左へ移る','右へ移る','右隣の電子が左の空席に入ると、今度は右に空席ができます。'],
 task:['正孔がある場合に、電場の向きに進む正孔の移動距離を格子間隔の何倍かで求めよう。右・左とも速さは電場の強さと同じ数値、電場なしでは0とする。',2,'速さと時刻の積を使います。'],
 run({p,dir,U},t){
   const E=(dir-1)*U,N=[2,6,1][p],P=[2,1,4][p],a=E*t,b=floor(a),f=a-b;
   return {v:[['電子の平均速度',-1.5*E,'相対値'],['正孔の平均速度',E,'相対値'],['正孔の移動距離',abs(a),'格子間隔']],
    status:E?'空席は'+(E>0?'右':'左')+'へ、席を埋める電子は'+(E>0?'左':'右')+'へ進みます。'+['電子と正孔は同数です。','電子が多数キャリアです。','正孔が多数キャリアです。'][p]:'電場がなければ平均の移動はありません。',
    draw(d){
      const X=i=>81+49*i,wrap=x=>(x%16+16)%16;
      d.text('電場',100,37,gold);d.vec(450-93*E,37,450+93*E,37,gold,4);
      d.rect(46,105,808,96,base,grid,2,8);d.text('自由に動ける電子',51,82,blue,20,'left');
      for(let i=0;i<N;i++){
        const x=X(wrap(16*i/N-1.5*a+3)),y=138+(i%2)*30;
        if(d.trace)d.dash(60,y,840,y,steel);mark(d,x,y,-1,blue,13);
        d.vec(x,y-22,x-21*E,y-22,blue,2.5)
      }
      d.text('価電子の席',50,242,ink,19,'left');d.text('空席が正孔',844,242,hot,18,'right');
      const vacant=i=>wrap(i-3-b)%(16/P)===0;
      d.clip(55,264,790,126,()=>{
        for(let i=0;i<16;i++){
          d.circle(X(i),311,19,base,steel,2);
          if(!vacant(i)&&!vacant(i-1))mark(d,X(i),311,-1,blue,11)
        }
        for(let i=-1;i<16;i++)if(vacant(i)){
          // The vacancy shifts as its neighbouring electron hops into the empty site.
          d.fade(1-f,()=>d.circle(X(i),311,21,null,hot,4));d.fade(f,()=>d.circle(X(i+1),311,21,null,hot,4));mark(d,X(i+1-f),311-13*sin(PI*f),-1,blue,11);
          if(E)d.arrow(X(i+.5)+18*Math.sign(E),273,X(i+.5)-18*Math.sign(E),273,blue,2.8);
          if(E)d.arrow(X(i+.5)-18*Math.sign(E),351,X(i+.5)+18*Math.sign(E),351,hot,2.8)
        }
      });
      d.text(['真性半導体','n型半導体','p型半導体'][p],149,429,wire);
      d.text('電子の移動',450,429,blue);d.text('正孔の移動',741,429,hot)
    }}
 }
});
// One settled period of an ideal rectifier. During conduction the current
// in the diode is C dV/dt + V/R. At its zero the isolated RC discharge starts.
function rectifier({f,p,C,R,U}){
  const w=tau*f/1000,cycle=p?PI:tau,H=R*C,off=PI-Math.atan(w*H);
  const value=t=>{
    const x=w*t%cycle,y=max(0,sin(x));
    if(!C)return y*U;
    const d=x<off?cycle+x-off:x-off;
    return U*max(y,sin(off)*exp(-d/(w*H)))
  };
  const valley=C?solve(x=>sin(x)-sin(off)*exp(-(cycle+x-off)/(w*H)),0,PI/2):0;
  return {value,valley:U*sin(valley),off,cycle,w}
}
lab('E31','波と波の間で、コンデンサーはどれだけ放電する？',[
 c('p','整流方式','半波|全波',1),r('C','平滑用の電気容量',0,120,2,22,'µF'),r('R','負荷抵抗',.2,5,.2,1,'kΩ'),r('f','交流周波数',40,80,5,50,'Hz'),r('U','入力電圧の最大値',2,20,1,10,'V')
],{
 len:s=>3000/s.f,continuous:true,timeUnit:'ms',pace:5,start:18,trace:true,
 presets:[['半波のみ',{p:0,C:0}],['全波のみ',{p:1,C:0}],['平滑する',{p:1,C:22,R:1}],['大きな容量',{p:1,C:100,R:1}]],
 formula:'非導通の間　V = V₀ exp(−Δt/RC)　　リプル幅 = V最大 − V最小',
 note:'理想ダイオード・内部抵抗なし、充電を何度も繰り返した定常波形。ダイオード電流がゼロになる時点から放電させ、次に整流電圧が上回るまで負荷に電流を流します。横軸は3周期分です。',
 quiz:['同じ負荷と容量で半波から全波に変えると、充電の間隔は？','半分になる','2倍になる','負の半周期も向きを反転して利用します。'],
 task:['入力の山の電圧と出力の最低電圧から、リプル幅を求めよう。',2,'理想整流では出力の最大値は入力の振幅と同じです。'],
 run(s,t){
   const {value,valley,w,cycle}=rectifier(s),{U,f,R,p,C}=s,y=value(t),rect=x=>max(0,sin(x*w%cycle))*U;
   return {v:[['出力電圧',y,'V'],['最低電圧',valley,'V'],['リプル幅',U-valley,'V',3],['負荷電流',y/R,'mA']],
    status:C?y>rect(t)+.00001?'ダイオードは非導通。コンデンサーから負荷に電流が流れます。':'入力側が負荷を支え、コンデンサー電圧は整流波形に沿います。':'平滑なし。出力電圧は山の間でゼロになります。',
    draw(d,u){
      const from=max(0,t-3000/f),to=from+3000/f,z=d.chart(86,158,744,255,from,to,-U*1.1,U*1.1,'時刻 (ms)','電圧 (V)',{nx:6});
      z.plot(x=>U*sin(w*x),steel,3,from,to,400);
      if(d.trace)d.dashed(()=>z.plot(rect,blue,2.5,from,to,450));
      z.plot(value,gold,3.5,from,to,660);z.mark(t,y,gold);
      d.dash(86,z.Y(valley),837,z.Y(valley),hot);d.dim(843,z.Y(valley),843,z.Y(U),'',hot,10);
      d.text('入力',217,128,muted,18);d.text('整流後',329,128,blue,18);d.text('出力',453,128,gold,18);d.text('最低電圧',743,128,hot,18);
      d.rect(73,25,161,68,base,blue);d.text(p?'全波整流':'半波整流',154,59,blue);
      d.path([[234,27],[763,27],[763,93],[234,93]],wire,2.8);res(d,763,60,37,'R',hot,true);
      if(C){d.line(494,27,494,93,wire,2);cap(d,494,60,94,y/U);d.text('C',422,59,ink);d.text(fmt(100*y/U,0)+' %',584,60,gold,17)}
    }}
 }
});
lab('E32','光の進む向きを、電場と磁場の向きから決められる？',[
 c('p','観察する場','両方|電場 E|磁場 B'),c('dir','進行方向','＋x|−x'),r('A','電場の振幅',.25,2,.05,1,'V/m'),r('l','波長',1,4,.1,2,'m'),r('a','偏光の角度',0,180,5,0,'°')
],{
 len:s=>s.l/.299792458*2,pace:s=>s.l/.299792458/5,timeUnit:'ns',continuous:true,start:.6,vec:true,trace:true,yaw:-.54,pitch:.47,
 presets:[['電場だけ',{p:1}],['磁場だけ',{p:2}],['同時に見る',{p:0}],['逆に進む波',{dir:1,p:0}]],
 formula:'B₀ = E₀/c　　λf = c　　進行方向は E × B の向き',
 note:'真空を進む直線偏光の平面波の一断面です。電場と磁場は別の尺度で描きます。色がついた帯は振動面の補助です。偏光角0°では電場は +y、磁場は +z 向きを正とし、偏光角を変えると両方の基準軸を同じ角度だけ回します。進行方向を逆転すると磁場の符号が反転します。1周期を5秒で示します。',
 quiz:['進行波のある点で電場がゼロの瞬間、磁場の大きさは？','ゼロ','最大','真空中を一方向に進む平面波の電場と磁場は同位相です。'],
 task:['真空中の光速を 3.00×10⁸ m/s として、振動数を MHz で求めよう。',2,'光速を波長で割り、10⁶ Hz が1 MHzとして換算します。'],
 run({p,dir,A,l,a},t){
   const h=dir?-1:1,e=[0,cos(a*rad),sin(a*rad)],b=[0,-h*sin(a*rad),h*cos(a*rad)],wave=x=>sin(tau*(.299792458*t-h*x)/l),E=A*wave(0);
   return {v:[['原点の電場成分',E,'V/m',3],['原点の磁場成分',h*E/.299792458,'nT',3],['振動数',299.792458/l,'MHz'],['周期',l/.299792458,'ns',3]],
    status:'電場と磁場は直交し、同じ場所で同時にゼロになります。'+(dir?'磁場の軸を反転させると −x へ進みます。':'電場から磁場へ右ねじを回すと ＋x の向きです。'),
    draw(d){
      const v=d.view(450,246,98),X=x=>[x,0,0],K=.91*A;
      v.line(X(-3.6),X(3.6),wire,2.5);
      for(let i of [1,2])if(p===0||p===i){
        const ax=i===1?e:b,col=i===1?gold:cyan,P=(x,f=wave(x))=>V.add(X(x),ax.map(h=>h*K*f)),qs=seq(321,j=>P(-3.4+j*6.8/320));
        if(d.trace){d.fade(.115,()=>v.poly([...qs,X(3.4),X(-3.4)],col));v.line(P(0,-1.2),P(0,1.2),col,1.5)}
        if(d.vectors)for(let j=-14;j<=14;j++){const x=j*.24;if(abs(wave(x))*K>.09)v.arrow(X(x),P(x),col,j===0?4:1.65,j===0?10:6)}
        v.path(qs,col,3.7);d.circle(...v.p(P(0)),6,col,base,2)
      }
      v.arrow(X(2.68*h),X(3.79*h),green,5);d.circle(...v.p(X(0)),4,ink);
      d.text('電場 E',109,37,gold);d.text('磁場 B',244,37,cyan);d.text('進行方向 '+(h>0?'＋x':'−x'),776,446,green,18)
    }}
 }
});

const stations=[600,1000,1500],tune=(k,L=240)=>1e12/((tau*k)**2*L);
lab('E33','同時に届く三つの電波から、どうやって一局を選ぶ？',[
 r('C','可変コンデンサー',25,480,.1,105.5,'pF'),r('R','回路の抵抗',15,240,5,55,'Ω'),r('L','自己インダクタンス',210,300,5,240,'µH'),
 ...stations.map(k=>action(k+' kHz に合わせる',(s,u)=>u.set({C:tune(k,s.L)})))
],{
 hint:'つまみを回すか、共振曲線の上で受信周波数を選ぶ',
 trace:true,presets:[['選択を鋭く',{R:15}],['帯域を広く',{R:240}]],
 formula:'f₀ = 1/(2π√LC)　　抵抗の電圧比 = R / √{R² + (ωL − 1/ωC)²}',
 note:'3局の搬送波の電圧振幅を等しくし、直列RLC回路で抵抗にかかる電圧を取り出します。下は同じ時間軸で見た入力と出力です。復調・音声は扱いません。',
 quiz:['コイルを変えずに高い周波数の局を選ぶには？','電気容量を小さくする','電気容量を大きくする','共振周波数は電気容量の平方根に反比例します。'],
 task:['選局の中心になる共振周波数を kHz で求めよう。',0,'µH は 10⁻⁶ H、pF は 10⁻¹² F として f₀ を計算します。'],
 run({L,C,R}){
   const f0=1e6/(tau*sqrt(L*C)),X=f=>tau*f*L*.001-1e9/(tau*f*C),A=f=>R/hypot(R,X(f)),levels=stations.map(A),k=levels.indexOf(max(...levels)),a=(C-25)/455;
   return {v:[['共振周波数',f0,'kHz'],...stations.map((v,j)=>[v+' kHz の出力',100*levels[j],'%'])],
    status:'最も強い成分は '+stations[k]+' kHz です。抵抗を小さくすると、共振する周波数の近くだけが通りやすくなります。',
    draw(d,u){
      const z=d.chart(297,53,545,171,300,2300,0,1,'','電圧比　／　横軸は周波数 (kHz)',{ny:2,nx:5});
      z.plot(A,wire,2.9,300,2300,1400);z.mark(f0,1,wire);
      for(let j=0;j<3;j++){
        const col=[blue,gold,hot][j],f=stations[j];
        d.line(z.X(f),z.Y(0),z.X(f),z.Y(levels[j]),col,6);z.point(f,levels[j],col);
        d.text(f+' kHz',408+167*j,276,col,17)
      }
      d.zone(297,53,545,171,x=>u.set({C:tune(300+2000*(x-297)/545,L)}));
      const b=PI*(.75+1.5*a),P=t=>[132+78*cos(t),136+78*sin(t)];
      d.circle(132,136,80,dark,steel,3);
      d.arc(132,136,85,PI*.75,b,green,5);
      d.arrow(132,136,...P(b),green,6);d.text('C',132,136,ink);
      d.text(fmt(C,1)+' pF',132,250,green);
      d.zone(40,42,185,185,(x,y)=>u.set({C:25+455*clamp(((atan2(y-136,x-132)+tau*2-PI*.5)%tau-PI*.25)/(PI*1.5))}));
      for(const j of [0,1]){
        const h=334+85*j;
        d.text(j?'出力':'入力',107,h,j?green:ink,18);d.line(194,h,850,h,steel,1.5);
        if(j||d.trace)d.path(seq(701,i=>[194+i*656/700,h-12*stations.reduce((s,k)=>s+(j?A(k):1)*sin(tau*i/700*.01*k-(j?atan2(X(k),R):0)),0)]),j?green:ink,2.4)
      }
      d.text('同じ 10 µs を表示',850,463,muted,16,'right')
    }}
 }
});
lab('E34','導体棒を動かし続けても、なぜ制動力が弱まる？',[
 r('v','棒の速度',.4,3,.1,2,'m/s'),r('B','磁場（手前が正）',-1,1,.05,.6,'T'),r('l','レールの間隔',.2,.8,.05,.5,'m'),r('R','直列抵抗',1,10,.5,5,'Ω'),r('C','電気容量',10,80,5,40,'mF')
],{
 len:s=>s.R*s.C*.006,pace:s=>s.R*s.C*.00085,precision:4,start:.13,trace:true,vec:true,
 presets:[['動き出し',{},0],['時定数の後',{},s=>s.R*s.C*.001],['十分に充電',{},s=>s.R*s.C*.006],['磁場を反転',(s,u)=>u.set({B:-s.B},0,true)]],
 formula:'ℰ = Bℓv　　Vᶜ = ℰ {1 − exp(−t/RC)}　　I = (ℰ − Vᶜ)/R　　F制動 = |BℓI|',
 note:'外力で速度を一定に保ち、時刻0では未充電。棒を下向きに流れる電流と下側極板の電位が高いときを正とします。自己誘導とレールの抵抗を無視し、横方向の縮尺は走行距離に合わせます。',
 quiz:['磁場の向きを逆にすると制動力は？','やはり左向き','右向きになる','電流の向きも反転するため、力はやはり運動を妨げます。'],
 task:['動き始めの制動力の大きさを mN で求めよう。',3,'未充電の瞬間の電流は ℰ/R です。これを磁場から受ける力の式に代入します。'],
 run({v,l,R,C,B},t){
   const E=B*l*v,T=R*C*.001,x=E/R,F=B*l*x,V=q=>E*(1-exp(-q/T)),I=q=>x*exp(-q/T),m=1000*F;
   return {v:[['極板間電圧',V(t),'V',4],['棒を流れる電流',I(t)*1000,'mA',3],['制動力',m*exp(-t/T),'mN',3],['最初の制動力',m,'mN',3]],
    extra:[['運動起電力',E,'V',4],['走行距離',v*t,'m',4]],
    status:!B?'磁場がないので、運動起電力も制動力もゼロです。':'運動起電力は '+fmt(E,3)+' V。充電が進むと、棒を流れる電流と左向きの力がともに小さくなります。',
    draw(d,u){
      const x=376+395*t/u.duration,y=136,H=41+65*l;
      if(B)for(let i=0;i<7;i++)for(let j=-1;j<=1;j++)symbol(d,330+80*i,136+j*H*.65,B,blue,8);
      for(let h of [-H,H])d.line(110,y+h,846,y+h,wire,4);
      d.line(110,y-H,110,y+H,wire,3);cap(d,110,y,106,E?-V(t)/abs(E):0);res(d,222,y-H,90,'R',gold);
      d.line(x,y-H-8,x,y+H+8,gold,11);d.vec(x,23,x+v*32,23,green,4);
      if(abs(I(t))>1e-10){
        d.vec(x,y,x-171*exp(-t/T),y,hot,5);
        d.arrow(x,y-.62*H*Math.sign(E),x,y+.62*H*Math.sign(E),cyan,4)
      }
      const z=d.chart(86,311,737,119,0,6,0,1,'経過時間 / RC','最大値を1とした大きさ',{nx:6,ny:2});
      d.text('電圧',473,282,gold,18);d.text('電流',594,282,cyan,18);d.text('制動力',734,282,hot,18);
      for(let i=0;i<2;i++){
        const fn=q=>E?(i?exp(-q):1-exp(-q)):0,col=i?cyan:gold;
        if(d.trace)d.fade(.34,()=>z.plot(fn,col));z.plot(fn,col,3,0,t/T);z.mark(t/T,fn(t/T),col)
      }
      if(E)d.dashed(()=>z.plot(q=>exp(-q),hot,3,0,t/T))
    }}
 }
});

})();
