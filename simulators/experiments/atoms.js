/* 原子　電子・原子スペクトル・量子・放射線 */
(() => {
'use strict';
const {lab,r,c,action,seq,fmt,solve,random,clamp,mix,V,ink,muted,grid,base,blue,hot,gold,green,pink,lilac,cyan,wire,dark,steel,
  sin,cos,tan,asin,acos,atan2,sqrt,hypot,abs,min,max,exp,log,floor,round,pow,PI,tau,rad,g}=Lab;

const e=1.602176634e-19,em=1.75882001e11,h=6.62607015e-34,c0=299792458,hc=h*c0/e*1e9,h14=h/e*1e14;
const normal=R=>sqrt(-2*log(max(1e-15,R())))*cos(tau*R());
function beam(d,x,y,X,Y,w,col,n=6){
  d.local(x,y,atan2(Y-y,X-x),()=>{
    const l=hypot(X-x,Y-y);
    d.path(seq(90,i=>[l*i/89,w*sin(tau*n*i/89)]),col,2.8);d.arrow(l-14,0,l+1,0,col,2.8,8)
  })
}
function electron(d,x,y,r=8,col=cyan,q=-1){
  d.circle(x,y,r,col);d.line(x-.5*r,y,x+.5*r,y,dark,1.8);
  if(q>0)d.line(x,y-.5*r,x,y+.5*r,dark,1.8)
}
const waveColor=lambda=>lambda<410?lilac:lambda<490?blue:lambda<510?cyan:lambda<566?green:lambda<600?gold:hot;
const radius=({U,B})=>100*sqrt(2*U/em)/(B*.001);
lab('A01','直径をそのまま式に入れたら、比電荷は何倍になる？',[
 r('U','加速電圧',75,350,5,200,'V'),r('B','磁束密度',1.2,3,.05,1.6,'mT'),r('D','測った直径',.5,11,.01,6,'cm'),
 action('直径を合わせる',(s,u)=>u.set({D:2*radius(s)}))
],{
 len:s=>2e12*PI/(em*s.B),timeUnit:'ns',pace:s=>2e12*PI/(5*em*s.B),start:6,continuous:true,yaw:-.56,pitch:.25,vec:true,trace:true,showTicks:true,
 hint:'左の装置を回転。右の正面図で両側のカーソルを円に合わせる',axes:['測った半径の2乗','加速電圧'],
 presets:[['弱い磁場',{B:1.2}],['強い磁場',{B:3}],['150 V',{B:1.6,U:150}],['2倍の300 V',{B:1.6,U:300}]],
 formula:'eU = mv²/2　　evB = mv²/r　　e/m = 2U/(B²r²)　　r = D/2',
 note:'加速後の速度と磁場は直交。古典力学で計算し、1周を5秒に延ばしています。左右のコイルは磁場をつくる装置の模式図です。カーソルの読みは正面図の実寸目盛りで測り、比電荷はその測定値から計算します。',
 quiz:['直径を半径だと思って代入すると、求めた比電荷は？','本来の1/4','本来の1/2','半径の2乗が分母に入るので、分母が4倍になります。'],
 task:['カーソルで測った直径を使い、電子の比電荷の大きさを 10¹¹ C/kg 単位で求めよう。',2,'mT は10⁻³ T、直径を2で割って cm から m に換算します。'],
 run(s,t){
   const {B,U,D}=s,R=radius(s),I=2*U/((.001*B)**2*(D*.005)**2)*1e-11,A=em*.001*B*t*1e-9;
   return {v:[['測った半径',D/2,'cm',3],['速さ',sqrt(2*U*em)*1e-6,'×10⁶ m/s'],['測定からの比電荷',I,'×10¹¹ C/kg',4],['直径の読みの誤差',D-2*R,'cm',3]],
    extra:[['測った半径の2乗',D*D/4,'cm²',4]],
    status:abs(D-2*R)<.02?'円の両端に合いました。電圧・磁場を変えても同じ比電荷が得られるか試しましょう。':'右の黄色い縦線を円の両端に合わせて、直径の半分を使います。',
    draw(d,u){
      const v=d.view(239,236,30),P=a=>[R*cos(a),R*sin(a),0];
      for(const z of [-2.6,2.6]){
        v.path(v.ring([0,0,z],5.9,2),steel,12);v.path(v.ring([0,0,z],5.9,2),hot,4)
      }
      if(d.vectors)for(let j of [-3,0,3])v.arrow([j,0,-3.7],[j,0,3.7],blue,3);
      const qs=seq(121,i=>P(i*tau/120));
      if(d.trace){v.path(qs,green+'34',15);v.path(qs,green,3)}
      v.path(seq(36,i=>P(A-.8+.8*i/35)),cyan,5);d.ball(...v.p(P(A)),8,ink);
      if(d.vectors){v.arrow(P(A),V.add(P(A),[-1.35*sin(A),1.35*cos(A),0]),gold,3);v.arrow(P(A),P(A).map(x=>x*.56),pink,3)}
      d.text('一様磁場 B',117,32,blue,18);d.text('ローレンツ力',320,32,pink,18);d.text('コイルと電子線',245,450,ink,18);
      const x=679,y=218,K=30;
      d.text('正面から測る',x,29,ink,19);d.circle(x,y,R*K,null,green,3.5);
      d.ruler(x-6*K,393,x+6*K,393,6,.2,'cm',-6,wire,5);
      d.circle(x+R*K*cos(A),y-R*K*sin(A),6,ink);
      d.dash(x-6*K,y,x+6*K,y,steel);
      for(let j of [-1,1]){
        const X=x+D*K*j/2;d.line(X,74,X,390,gold,2);d.handle(X,y,i=>u.set({D:abs(i-x)*2/K}),18);
        d.zone(X-14,74,28,317,i=>u.set({D:abs(i-x)*2/K}))
      }
      d.text('直径 '+fmt(D)+' cm',x,462,gold,19)
    }}
 }
});
const oils=[[.82,2],[1.02,3],[1.15,5],[.91,4],[1.24,6],[.75,1]];
function oil({p,U}){
  const [a,k]=oils[p],r=a*1e-6,W=4/3*PI*r**3*(900-1.2)*g,K=6*PI*1.81e-5*r,F=k*e*U/.004;
  return {r,a,k,W,K,F,rest:.004*W/(k*e),vf:W/K*1e6,v:(F-W)/K*1e6}
}
lab('A02','何個の電子が油滴についているか、浮いたときの電圧から分かる？',[
 c('p','調べる油滴','A|B|C|D|E|F'),r('U','上の極板の電圧',0,600,.1,180,'V'),
 action('電場を切って落とす',(s,u)=>u.set({U:0},0,true)),action('静止に合わせる',(s,u)=>u.set({U:oil(s).rest},0,true))
],{
 len:6,pace:1,start:1.4,vec:true,trace:true,showTicks:true,axes:['油滴の半径','静止時の電荷の大きさ'],
 presets:[['電場なし',{U:0}],['上へ動かす',{U:530}],['位置を戻す',(s,u)=>u.at(0,false)]],
 formula:'W = (ρ油 − ρ空気)4πr³g/3　　W = 6πηrv落下　　静止時 |q| = Wd/U',
 note:'負に帯電した油滴、極板間隔4.0 mm、油と空気の密度900、1.2 kg/m³、粘性係数1.81×10⁻⁵ Pa·s。観察範囲は中央600 µm。終端速度に達した状態を示し、すべり補正、ブラウン運動は省きます。静止判定は速さ0.06 µm/s以下です。',
 labGuide:'電場なしの速さを読み、電圧を合わせて静止させます。油滴を替え、静止時の電荷の大きさが何の整数倍か調べます',
 quiz:['同じ半径で負の電荷が2倍になると、静止電圧は？','1/2','2倍','重力から浮力を引いた力は変わらず、電気力が電荷と電圧の積に比例します。'],
 task:['電場を切ったときの終端速度を使い、油滴の半径を µm で求めよう。密度差898.8 kg/m³、η = 1.81×10⁻⁵ Pa·s。',2,'r² = 9ηv落下 / (2Δρg)。g は 9.8 m/s² とします。'],
 run(s,t){
   const {U}=s,{a,W,F,v,vf}=oil(s),still=abs(v)<=.06,Q=still&&U?W*.004/U*1e19:'未静止',pos=t*v;
   return {v:[['電場なしの速さ',vf,'µm/s',3],['上向きの速度',v,'µm/s',3],['油滴の半径',a,'µm',3],['静止時の電荷の大きさ',Q,'×10⁻¹⁹ C',3]],
    extra:[['浮力を引いた重さ',W*1e15,'fN',3]],
    status:still?'ほぼ静止しました。電荷の大きさを記録して、別の油滴と比べましょう。':abs(pos)>300?'油滴が観察範囲から出ました。位置を戻して電圧を調整します。':v>0?'上向きの電気力が大きく、浮き上がります。':'下向きに落ちています。上の極板の電圧を上げてみましょう。',
    draw(d,u){
      const X=228,Y=q=>233-.54*q;
      d.rect(70,66,327,334,dark,steel,2);d.text('観察窓　油滴 '+('ABCDEF'[s.p]),230,33,ink);
      for(let j=-3;j<=3;j++){
        const y=Y(j*100);d.line(70,y,397,y,j===0?muted:grid,1.6);d.text(j*100,63,y,muted,15,'right')
      }
      d.text('位置 (µm)',228,438,muted,18);
      if(d.trace)d.clip(70,68,326,329,()=>{for(let j=0;j<=t*5;j++)d.circle(X,Y(v*j/5),4,steel)});
      if(abs(pos)<=300)d.ball(X,Y(pos),12*a,gold);
      const x=630,h=233;
      for(const sign of [-1,1]){
        d.rect(481,h+178*sign-8,307,16,sign===-1?hot:blue);
        d.text(sign===-1?'＋ '+fmt(U,1)+' V':'0 V',x,h+205*sign,sign===-1?hot:blue,19)
      }
      if(U)for(let i of [-1,1])d.vec(x+i*127,77,x+i*127,78+299*U/600,blue,2);
      d.ball(x,h,27*a,gold);d.text('−',x,h,dark,29);
      const k=133/max(W,F);d.vec(x-25,h,x-25,h-k*F,green,5);d.vec(x+25,h,x+25,h+k*W,hot,5);
      d.text('電気力',661,116,green,18,'left');d.text('重力 − 浮力',633,346,hot,17,'right');d.text('粘性抵抗を除く',632,469,muted,16)
    }}
 }
});
const photon=f=>h14*f;
function threshold({f,W}){return max(0,photon(f)-W)}
lab('A03','光電流がちょうどゼロになる逆電圧は何で決まる？',[
 r('f','光の振動数',4,16,.25,10,'×10¹⁴ Hz'),r('W','仕事関数',1.5,4,.1,2.2,'eV'),r('P','光の強さ',1,10,1,5,'相対値'),r('U','逆電圧',0,5.5,.01,1,'V'),
 action('電流が消える境界を探す',(s,u)=>u.set({U:Math.ceil(threshold(s)*100)/100}))
],{
 len:4,start:1,continuous:true,pace:.6,trace:true,axes:['光の振動数','測った阻止電圧'],
 presets:[['振動数が不足',{f:4,W:2.2,U:0}],['弱い光',{P:2,f:10,U:1}],['強い光',{P:10,f:10,U:1}]],
 formula:'eV₀ = hf − W　　傾き ΔV₀/Δf = h/e',
 note:'入射光の強さは単位時間に入る光子数に比例。飛び出す電子の初期運動エネルギーのうち電極に垂直な成分を一様分布とした簡略モデルです。阻止電圧の測定分解能は0.01 Vです。電極間の飛行は時間を延ばした模式図です。',
 labGuide:'周波数ごとに電流が初めてゼロになる逆電圧を記録します。横軸が10¹⁴ Hz単位なので、直線の傾きに e を掛け10¹⁴で割ると h が求まります',
 quiz:['同じ振動数のまま光を強くすると、阻止電圧は？','変わらない','大きくなる','光子1個のエネルギーは振動数で決まります。'],
 task:['光電子の最大運動エネルギーを eV で求めよう。光電子が出なければ0とする。h/e = 4.136×10⁻¹⁵ V·s。',1,'hf から仕事関数を引きます。光子エネルギーが足りなければ電子は出ません。'],
 run(s,t){
   const {f,U,W,P}=s,V=threshold(s),current=q=>V>0?P*max(0,1-q/V):0,hit=V>0&&U>=V&&U<V+.0100001;
   return {v:[['光電流',current(U),'µA',4],['最大運動エネルギー',V,'eV',4],['測った阻止電圧',hit?U:'未測定','V'],['光子エネルギー',photon(f),'eV',4]],
    status:V<=0?'光子のエネルギーが足りず、電子が放出されません。':hit?'電流が消える境界です。振動数と逆電圧の組を記録しましょう。':U>=V?'逆電圧が高すぎます。少し戻して境界を探しましょう。':'一部の電子が右の電極に届いています。',
    draw(d){
      d.rect(69,92,324,269,base,wire,3,36);d.rect(110,136,14,189,hot);d.rect(344,136,14,189,blue);
      d.text('陰極',109,380,hot,18);d.text('陽極',352,380,blue,18);
      d.text('＋',124,113,hot,21);d.text('−',348,113,blue,21);
      for(let j=0;j<min(P,6);j++)beam(d,21+j*11,54,108,160+j*22,4,waveColor(c0*1e-5/f),round(f*.7));
      if(V)for(let i=0;i<P*3;i++){
        const k=(i*.618)%1+.01,age=(t+.63*i)%2,a=U/V,X=q=>2*sqrt(min(1,k))*q-a*q*q,x=X(age);
        if(x<0||x>=1||a<=k&&age*sqrt(k)>1)continue;
        const y=153+((i*47)%161);electron(d,130+x*208,y,6)
      }
      d.text('逆電圧 '+fmt(U)+' V',234,441,ink,21);
      const z=d.chart(497,92,357,267,0,5.5,0,10,'逆電圧 (V)','光電流 (µA)',{nx:5});
      if(d.trace)z.plot(current,cyan,3.5);z.mark(U,current(U));
      d.text('振動数を変えて境界を記録',669,450,muted,17)
    }}
 }
});

const newTrial=action('もう一度試す',(s,u)=>{u.newRun();u.at(0,true)});
const kindNames=['α線','β⁻線','γ線'],trackCols=[gold,blue,lilac];
function track(p,n){
  const R=random(n*137+501),S=p===0?1.55+R()*.5:p===1?3.7:2.7;
  const a=[p===2?-.46:-1.91,.23-R()*.39,-.36+R()*.45],pts=[a];
  let h=(R()-.5)*.22,w=(R()-.5)*.32;
  for(let j=0;j<96;j++){
    const b=pts[j],f=(p===0?.002:.041)*(.9+j/90);
    h=clamp(h+(R()-.5)*f*2.1,-.5,.5);w=clamp(w+(R()-.5)*f*2.7,-.7,.7);
    pts.push(V.add(b,[cos(h)*cos(w),sin(h),cos(h)*sin(w)].map(x=>x*S/96)))
  }
  return {pts,S}
}
lab('A04','何が水滴の列として残る？　γ線そのものの跡は見える？',[
 c('p','入射する放射線','α線|β⁻線|γ線|伏せて出題'),c('reveal','答えの表示','伏せる|種類を表示',1),
 action('次の飛跡',(s,u)=>{u.newRun();u.at(0,true)})
],{
 len:4,start:2.7,pace:.75,yaw:-.38,pitch:.55,trace:true,
 presets:[['α線の例',{p:0}],['β⁻線の例',{p:1}],['二次電子の例',{p:2}],['見分ける',(s,u)=>{u.newRun();u.set({p:3,reveal:0},0,true)}]],
 formula:'拡大図の実際の長さ = 図で測った道のり × 縮尺',
 note:'過飽和蒸気がイオンの周囲で凝結する様子を模式化しています。γ線については相互作用して二次電子が出た事例を選び、破線で入射経路を補いました。太さ・曲がり方だけで粒子を断定できません。長さと時間は表示用の例です。',
 quiz:['γ線を入射したときに見える細い飛跡の主な候補は？','二次電子','γ線そのもの','γ線が物質と相互作用して生じた荷電粒子が通った跡です。'],
 task:['この模型の道のりを cm に換算しよう。図の長さ1に対して実長は2 cm。',1,'曲がった軌跡に沿って測った長さを2倍します。'],
 run({p,reveal},t,u){
   const k=p<3?p:floor(random(9153+u.run*1093)()*3),{pts,S}=track(k,u.run),seen=clamp((t-.12)/2.1),n=floor(96*seen);
   return {v:[['図での道のり',n*S/96,'目盛',3],['模型上の飛程',n*S/48,'cm',3],['事例',reveal?kindNames[k]:'？','']],
    status:!reveal?'飛跡の太さと曲がり方、現れ始めた位置に注目して種類を考えましょう。':['太く短い、ほぼまっすぐな飛跡の例です。','散乱しながら細く長く進む飛跡の例です。','入射経路に水滴はつきません。途中で生じた二次電子の跡を見ています。'][k],
    draw(d){
      const v=d.view(434,243,128),col=reveal?trackCols[k]:ink,R=random(88+u.run),A=pts[0];
      v.box([-2.15,-.65,-1.23],[2.15,.65,1.23],steel,.13);
      for(let j=0;j<180;j++)d.fade(.32*R(),()=>d.circle(...v.p([R()*4-2,-.52+R()*.94,R()*2.4-1.2]),R()+.6,wire));
      if(k===2&&d.trace&&reveal)d.dashed(()=>v.line([-2.05,A[1],A[2]],A,lilac,2));
      for(let i=0;i<n;i++){
        const q=pts[i];
        for(let j=0;j<(k===0?5:1);j++){
          const a=k===0?.085:.024;
          const x=V.add(q,seq(3,()=>a*(R()-.5)));
          d.fade(.42+.49*R(),()=>d.ball(...v.p(x),(k===0?2.2:1.3)+R()*1.7,col))
        }
      }
      if(n>0&&n<96)d.ball(...v.p(pts[n]),4.8,ink);
      if(reveal)d.text(['α線の飛跡','β⁻線の飛跡','二次電子の飛跡'][k],53,39,col,20,'left');
      d.text('霧箱　／　飛跡の立体模型',845,450,muted,18,'right')
    }}
 }
});
function countBefore(sorted,t){
  let a=0,b=sorted.length;
  while(a<b){const m=(a+b)>>1;if(sorted[m]<=t)a=m+1;else b=m}
  return a
}
function lifetime(N,id){
  const R=random((id*982451653+35871)>>>0);return seq(N,()=>-log(1-R())/Math.LN2)
}
lab('A05','半減期に、毎回ちょうど半分の原子核が残る？',[
 c('k','最初の原子核の数','8|32|100|400|2000',1),r('H','半減期',1,10,.5,3,'s'),c('m','平均を取る試行数','5|25|100',1),newTrial
],{
 len:s=>s.H*4,pace:s=>s.H*.48,start:3,trace:true,
 presets:[['8個で試す',{k:0}],['2000個で試す',{k:4}],['半減期の瞬間',{},s=>s.H],['次の試行の半減期',(s,u)=>{u.newRun();u.at(s.H)}]],
 formula:'生き残る確率 = (1/2)^(t/T)　　残存数の期待値 = N₀ (1/2)^(t/T)',
 note:'独立な壊変時刻を指数分布からサンプリングします。水色は1試行、緑は選んだ試行数の平均、黄色の破線が理論値です。粒の図は最大400個の標本を示します。',
 quiz:['最初が8個の場合、半減期の後に5個残ることは？','あり得る','あり得ない','一つ一つの壊変時刻は確率的です。4個は期待値です。'],
 task:['この時刻に残る原子核の数の期待値を求めよう。',1,'経過した半減期の回数 t/T を指数に入れます。'],
 run({k,H,m},t,u){
   const N=[8,32,100,400,2000][k],M=[5,25,100][m],key=[N,M,u.run].join();
   if(u.data.key!==key){
     const a=lifetime(N,u.run),b=a.slice();
     for(let j=1;j<M;j++)b.push(...lifetime(N,u.run+j*13));
     Object.assign(u.data,{a,b:b.sort((a,b)=>a-b),arr:a.slice().sort((a,b)=>a-b),key})
   }
   const {a,b,arr}=u.data,p=t/H,F=x=>N*2**(-x),G=x=>N-countBefore(b,x)/M,n=N-countBefore(arr,p);
   return {v:[['今回の残存数',n,'個'],['期待値',F(p),'個'],['試行平均',G(p),'個'],['壊変した数',N-n,'個']],
    extra:[['試行番号',u.run,'']],
    status:t===H?'半減期が1回経過。残った数は '+n+' 個、理論上の期待値は '+N/2+' 個です。':'同じ条件でも試行ごとに段の位置が違います。緑の平均と黄色の理論値を比べましょう。',
    draw(d,u){
      const nn=min(400,N),nx=Math.ceil(sqrt(nn)),w=min(65,310/nx),ny=Math.ceil(nn/nx);
      for(let i=0;i<nn;i++){
        const x=196+(i%nx-(nx-1)/2)*w,y=235+(floor(i/nx)-(ny-1)/2)*w;
        if(a[i]>p)d.ball(x,y,w*.35,blue);else d.circle(x,y,.29*w,base,steel,1.3)
      }
      d.text(N>400?'先頭400個の標本':'1回分の原子核',195,45,ink,18);
      const z=d.chart(453,84,389,283,0,4*H,0,N,'時間 (s)','残っている数（個）');
      const pts=[[0,N]];
      for(let i=0;i<arr.length&&arr[i]<=p;i++)pts.push([H*arr[i],N-i],[H*arr[i],N-i-1]);
      z.data([...pts,[t,n]],blue,3);z.point(t,n,blue);
      if(d.trace){z.plot(t=>G(t/H),green,3.3);d.dashed(()=>z.plot(t=>F(t/H),gold,2.5))}
      d.dash(z.X(H),84,z.X(H),367,muted);
      d.text('今回',467,440,blue,18);d.text('試行平均',610,440,green,18);d.text('理論値',769,440,gold,18)
    }}
 }
});
lab('A06','陰極線の影と光点は、電場・磁場を反転するとどう動く？',[
 c('p','加える場','なし|電場|磁場',1),c('dir','場の向き','正|逆'),c('block','十字形の遮蔽物','置く|外す'),r('U','加速電圧',500,2000,100,1000,'V'),
 r('E','電場の強さ',0,1600,50,800,'V/m'),r('B','磁束密度',0,.16,.01,.08,'mT')
],{
 vec:true,trace:true,disable:(s,k)=>k==='E'&&s.p!==1||k==='B'&&s.p!==2||k==='dir'&&!s.p,
 presets:[['直進と影',{p:0,block:0}],['上向き電場',{p:1,dir:0}],['手前向き磁場',{p:2,dir:0}],['反転',(s,u)=>u.set({dir:1-s.dir})]],
 formula:'v = √(2eU/m)　　電場で y = −Ex²/(4U)　　磁場で r = mv/(eB)',
 note:'遮蔽物の直後から蛍光面まで20 cmの一様な場とします。正の電場は上、正の磁場は手前。電子束は平行、画面の変位は上向きが正です。影はビーム断面と一緒に移動します。',
 quiz:['上向き電場で陰極線が下へ曲がった。粒子の電荷の符号は？','負','正','電場と逆向きに電気力が働きます。'],
 task:['加速後の電子の速さを 10⁷ m/s 単位で求めよう。e/m ≈ 1.759×10¹¹ C/kg。',0,'電気力の仕事を電子の運動エネルギーに等しいと置きます。'],
 run({p,dir,block,U,E,B}){
   const h=dir?-1:1,v=sqrt(2*em*U),K=em*B*.001/v,Y=x=>!p?0:p===1?-h*E*x*x/(4*U):h*K*x*x/(1+sqrt(1-(K*x)**2)),D=Y(.2);
   return {v:[['速さ',v*1e-7,'×10⁷ m/s',4],['光点の変位',1000*D,'mm',3],['電荷の符号','負','']],
    status:!D?'まっすぐ進みます。遮蔽物を変えて蛍光面を見ましょう。':'電子線が'+(D>0?'上':'下')+'へ曲がり、'+(!block?'遮蔽物の影':'蛍光面の光点')+'も移動します。',
    draw(d){
      d.rect(40,119,495,209,base,steel,3,45);
      d.rect(68,185,55,77,steel,wire);d.text('陰極',96,369,ink);
      if(!block)d.rect(155,202,10,42,hot);
      if(p===1){
        for(let j=0;j<5;j++)d.vec(214+62*j,223+h*72,214+62*j,223-h*72,blue,2.8)
      }else if(p===2)for(let j=0;j<5;j++)for(let i of [-1,1]){
        const x=213+j*62,y=224+i*56;d.circle(x,y,11,null,blue,2);
        if(h>0)d.circle(x,y,3,blue);else for(const k of [-1,1])d.line(x-6,y-6*k,x+6,y+6*k,blue)
      }
      if(d.trace)for(let j of [-24,-12,0,12,24]){
        d.line(123,223+j,155,223+j,green,2.5);
        if(block||abs(j)>=24)d.path(seq(101,i=>[163+3.39*i,223+j-1600*Y(i*.002)]),green,2.5)
      }
      d.rect(501,144,10,162,green);
      d.text(!p?'場をかけない':p===1?(h>0?'電場 ↑':'電場 ↓'):(h>0?'磁場　手前向き':'磁場　奥向き'),300,61,blue);
      d.text('蛍光面を正面から見る',722,53,ink);d.circle(716,223,141,dark,steel,4);
      d.dash(592,223,838,223,muted,1.3);
      const y=223-2070*D;
      d.circle(716,y,65,green+'30');d.circle(716,y,61,green);
      if(!block){d.rect(703,y-42,26,84,dark);d.rect(676,y-13,80,26,dark)}
      d.text('変位 '+fmt(D*1000,2)+' mm',720,409,green);
      d.text('電子の進行方向 →',331,376,green,18)
    }}
 }
});
lab('A07','負に帯電した箔は、弱い紫外線と強い可視光でどう変わる？',[
 r('f','光の振動数',4,16,.25,11,'×10¹⁴ Hz'),r('P','光子の入射率',0,10,.5,4,'相対値'),r('W','仕事関数',2.5,5,.1,4.2,'eV'),r('Q','初めの負電荷の大きさ',4,20,1,12,'相対値'),
 action('帯電させ直す',(s,u)=>u.at(0,true))
],{
 len:12,pace:1,start:1.6,trace:true,
 presets:[['強い可視光',{f:5.5,P:10,W:4.2}],['弱い紫外線',{f:12,P:2,W:4.2}],['強い紫外線',{f:12,P:10,W:4.2}],['消灯',{P:0}]],
 formula:'光子のエネルギー = hf　　限界振動数 f₀ = W/h',
 note:'金属板を負に帯電させた実験に限定します。光電子の放出で中和するところまでを表示します。放出率はしきい値より上で光子数に比例する模式モデルで、箔の開きや電荷は相対値です。',
 quiz:['限界振動数より低い光を強くしても、光電子は？','出ない','多く出る','光子1個のエネルギーが足りないためです。'],
 task:['限界振動数を 10¹⁴ Hz を単位に求めよう。h/e = 4.136×10⁻¹⁵ V·s。',1,'仕事関数を eV で表し、h/e で割ります。'],
 run({f,P,W,Q},t){
   const ok=photon(f)>W,rate=ok?.72*P:0,q=max(0,Q-rate*t),a=q*.05;
   return {v:[['光子エネルギー',photon(f),'eV',3],['限界振動数',W/h14,'×10¹⁴ Hz',3],['残った電荷',-q,'相対値'],['箔の開き角',2*a/rad,'°']],
    status:!P?'光を当てていないので電荷が保たれます。':!ok?'1個の光子のエネルギーが不足し、箔は開いたままです。':!q?'負の電荷を失って箔が閉じました。':'電子が飛び出し、負電荷が減って箔が閉じていきます。',
    draw(d){
      d.rect(86,214,317,212,base,steel,3,22);d.line(246,162,246,261,wire,12);d.rect(138,151,216,16,wire,muted);
      for(const h of [-1,1]){
        const P=f=>[246+h*(4+141*f*sin(a)),261+141*f*cos(a)];
        d.line(...P(0),...P(1),gold,8);for(let j=0;j<round(q*.24);j++)electron(d,...P(.31+j*.145),7)
      }
      const col=waveColor(c0*1e-5/f);
      for(let j=0;j<Math.ceil(P);j++)beam(d,31+10*j,49,150+12*j,139,5,col,round(f*.63));
      if(q&&rate)for(let j=0;j<Math.ceil(rate);j++){
        const k=(t*1.2+j*.56)%1;electron(d,268+j*8+k*97,136-106*k,7)
      }
      const z=d.chart(516,113,337,228,0,12,0,20,'時間 (s)','負電荷の大きさ（相対値）');
      const F=x=>max(0,Q-rate*x);if(d.trace)d.fade(.34,()=>z.plot(F,blue));z.plot(F,blue,3.5,0,t);z.mark(t,q);
      d.text(P?f>7.5?'紫外線（色は模式表示）':'入射光 '+fmt(c0*1e-5/f,0)+' nm':'消灯',683,432,col,19)
    }}
 }
});

const ledWave=[630,590,530,470],ledOn=[1.82,1.98,2.35,2.78];
function ledV(k,i){
 return ledOn[k]+.052*log(max(1e-16,i))+.006*(i-1)
}
function ledI(k,v){return solve(i=>ledV(k,i)-v,1e-16,500)}
lab('A08','同じ電流を流すのに、青色と赤色のLEDで同じ電圧が必要？',[
 c('p','発光色','赤|黄|緑|青'),r('I','比べる電流',.1,5,.1,1,'mA'),r('U','LED両端の電圧',1,3.1,.001,1.82,'V'),
 action('目標の電流に合わせる',(s,u)=>u.set({U:ledV(s.p,s.I)}))
],{
 trace:true,axes:['光の振動数','測定電圧'],
 presets:ledWave.map((w,j)=>[w+' nm',(s,u)=>u.set({p:j,U:ledV(j,s.I)})]),
 formula:'E光子 = hc/λ　　eV順方向 ≈ E光子 はあくまで近似',
 note:'4色の仮想LEDです。順方向の電流と電圧は対数項と直列抵抗から作った例です。実際の順方向電圧には材料や電流、抵抗、温度も影響します。光子エネルギーと厳密に一致する量ではありません。',
 quiz:['発光波長が短いほど、1個の光子のエネルギーは？','大きい','小さい','E = hc/λ は波長に反比例します。'],
 task:['発光波長から光子1個のエネルギーを eV で求めよう。hc = 1240 eV·nm。',1,'波長を nm として1240を割ります。'],
 run({p,I,U}){
   const w=ledWave[p],f=c0*1e-5/w,F=hc/w,i=ledI(p,U),col=[hot,gold,green,blue][p];
   return {v:[['順方向電流',i,'mA',3],['光子エネルギー',F,'eV',3],['光の振動数',f,'×10¹⁴ Hz',3],['測定電圧',U,'V',3]],
    extra:[['発光波長',w,'nm']],
    status:abs(i-I)<.012*I?'同じ電流になりました。記録して、別の発光色に切り替えましょう。':i>I?'電流が大きすぎます。電圧を下げて比べましょう。':'目標より電流が小さいので、電圧を少し上げましょう。',
    draw(d){
      const b=clamp(sqrt(i/5)),x=196;
      for(let j=0;j<7;j++)d.fade(.04*b,()=>d.circle(x,182,87+14*j,col));
      for(const j of [-1,1])d.line(x+j*34,239,x+j*34,378,wire,9);
      d.rect(122,119,148,160,col+'24',col,3,30);d.circle(x,158,64,col+'25');d.rect(114,271,164,13,col);
      d.fade(b,()=>d.ball(x,180,49,col));d.line(160,242,203,177,wire,3);d.line(230,242,203,177,wire,3);
      if(i>.02)for(let j=0;j<3;j++)d.fade(b,()=>beam(d,270,135+31*j,368,77+45*j,5,col,6-p*.5));
      d.text(w+' nm',x,52,col,25);d.text('端子間 '+fmt(U,3)+' V',x,423,wire);
      const z=d.chart(464,79,378,302,1,3.2,0,6,'順方向電圧 (V)','電流 (mA)');
      for(let j=0;j<4;j++)if(d.trace||j===p)d.fade(j===p?1:.32,()=>z.data(seq(201,k=>[ledV(j,k*.03),k*.03]),[hot,gold,green,blue][j],j===p?3.6:2));
      d.dash(465,z.Y(I),842,z.Y(I),wire);z.mark(U,i,gold);
      if(i>6)d.text('6 mA を超えています',655,43,hot,18)
    }}
 }
});
// Wavelength in pm from the tabulated KL3 and KM3 transition energies in eV.
const xrayData=[[8.98048,8047.8227,8905.413],[20.00035,17479.372,19608.34]];
lab('A09','管電圧で動く場所と、標的を替えると動く場所は？',[
 r('U','管電圧',5,60,1,30,'kV'),c('p','標的','銅 Cu|モリブデン Mo'),r('I','管電流',1,10,.5,6,'mA'),r('x','波長カーソル',10,320,.1,154,'pm')
],{
 trace:true,hint:'スペクトル上の縦線を動かして波長を読む',axes:['管電圧の逆数','短波長端'],
 presets:[['低い管電圧',{U:8}],['銅・30 kV',{U:30,p:0,x:154.1}],['Mo・30 kV',{U:30,p:1,x:70.9}],['電圧を倍に',{U:60}]],
 formula:'eU = hc/λ最短　　特性線の光子エネルギー = 原子の準位差',
 note:'NIST の K殻の吸収端と Kα₁、Kβ₁ に相当する代表値を使用します。連続部は制動放射の形を簡略化し、特性線の高さと幅は観察用です。K系列以外や装置による吸収は省略します。',
 quiz:['管電圧を上げ続けると、現れている同一標的のKα線の位置は？','ほぼ変わらない','短波長側へ動く','標的原子のエネルギー準位差によって決まります。'],
 task:['連続スペクトルの短波長端を pm で求めよう。hc = 1240 eV·nm。',0,'管電圧を kV、波長を pm とすれば、数値は1240を管電圧で割ったものです。'],
 run({U,p,I,x}){
   const [cut,Ea,Eb]=xrayData[p],L=hc/U,a=hc*1000/Ea,b=hc*1000/Eb,F=l=>I*.145*max(0,1-L/l)*(L/l)**2*6.75*U/60;
   const G=l=>U<=cut||l<L?F(l):F(l)+I*.29*(1-cut/U)*(exp(-(((l-a)/1.62)**2))+.43*exp(-(((l-b)/1.23)**2)));
   return {v:[['短波長端',L,'pm',3],['Kα₁',U>cut?a:'未発生','pm',2],['Kβ₁',U>cut?b:'未発生','pm',2],['カーソル位置の強度',G(x),'相対値',3]],
    extra:[['管電圧の逆数',1/U,'1/kV',6]],
    status:U>cut?'K殻の電子をたたき出せる電圧です。標的だけを替えて黄色の特性線を見比べましょう。':'電圧が不足しています。この標的のK系列の特性線は現れません。',
    draw(d,u){
      d.rect(57,62,205,278,base,steel,3,27);d.rect(90,89,141,26,blue);d.text('陰極',161,42,blue,18);
      for(let j=-1;j<=1;j++)d.arrow(161+j*40,125,161+j*19,217+j*9,blue,3);
      d.line(97,219,211,276,p?wire:hot,20);d.line(155,248,155,327,p?wire:hot,20);
      for(let j=-1;j<=1;j++)beam(d,175,219,286,185+27*j,5,gold,7);
      d.text(p?'モリブデン':'銅',156,382,ink,21);d.text('K吸収端 '+fmt(cut,2)+' keV',154,426,muted,17);
      const z=d.chart(349,80,498,304,0,320,0,3.6,'波長 (pm)','強度（相対値）',{nx:4});
      z.plot(l=>l?G(l):0,gold,3,0,320,1000);
      if(d.trace)z.plot(l=>l?F(l):0,blue,2.4);
      d.dash(z.X(L),89,z.X(L),384,hot);d.text('短波長端',573,53,hot,17);
      d.text('連続部',744,53,blue,17);z.mark(x,G(x),green);d.zone(349,80,498,304,X=>u.set({x:(X-349)*320/498}))
    }}
 }
});
const electronWave=U=>h/sqrt(2*e/em*e*U)*1e12,spacing=[213,123];
function ringD(s,j=s.p){
  return 2*s.L*tan(2*asin(electronWave(s.U*1000)/(2*spacing[j])))
}
lab('A10','加速電圧を上げたとき、回折環はどちらへ動く？',[
 r('U','加速電圧',2,6,.1,4,'kV'),c('p','測る環','内側|外側'),r('L','試料から蛍光面まで',100,160,5,135,'mm'),r('D','直径の物差し',2,80,.1,25,'mm'),
 action('選んだ環に合わせる',(s,u)=>u.set({D:ringD(s)}))
],{
 showTicks:true,trace:true,hint:'物差しの縦線をドラッグして左右の環に重ねる',axes:['電圧の平方根の逆数','直径の物差し'],
 presets:[['2 kV',{U:2}],['4 kV',{U:4}],['6 kV',{U:6}]],
 formula:'λ = h/√(2meU)　　tan 2θ = D/(2L)　　2d sin θ = λ',
 note:'黒鉛の代表的な面間隔0.213 nmと0.123 nm、1次の回折を使用します。電子は非相対論近似、蛍光面は平面とし、環の見え方は模式的です。計算には物差しで測った直径を使います。',
 quiz:['加速電圧を上げると回折環の直径が小さくなる理由は？','電子の波長が短くなる','結晶の間隔が小さくなる','運動量が大きくなるほどド・ブロイ波長は短くなります。'],
 task:['測った直径・蛍光面までの距離・電子の波長から面間隔を pm で求めよう。',2,'2θ は arctan[D/(2L)]。半分の角の正弦と波長を使います。'],
 run(s){
   const {U,L,D,p}=s,lambda=electronWave(U*1000),a=.5*Math.atan(D/(2*L)),q=lambda/(2*sin(a));
   return {v:[['電子の波長',lambda,'pm',3],['ブラッグ角',a/rad,'°',3],['測定した面間隔',q,'pm'],['直径のずれ',D-ringD(s),'mm',3]],
    extra:[['電圧の平方根の逆数',1/sqrt(U),'1/√kV',5]],
    status:abs(D-ringD(s))<.12?'選んだ環に合いました。加速電圧を変えても同じ面間隔が得られるか試しましょう。':'黄色い2本の縦線を'+(p?'外側':'内側')+'の環に合わせましょう。',
    draw(d,u){
      const x=242,y=220,k=4.44;
      d.circle(x,y,193,dark,steel,5);d.ball(x,y,7,ink);
      for(let j of [1,0]){
        const r=.5*k*ringD(s,j);
        d.circle(x,y,r,null,green+'24',13);d.circle(x,y,r,null,j===p?green:'#48ba8b',j===p?4:2.3)
      }
      d.ruler(x-40*k,427,x+40*k,427,40,2,'mm',-40,muted,5);
      for(let j of [-1,1]){
        const X=x+j*D*k*.5;d.line(X,94,X,418,gold,2);
        d.handle(X,y,i=>u.set({D:2*abs(i-x)/k}),17);
        d.zone(X-15,93,30,325,i=>u.set({D:2*abs(i-x)/k}))
      }
      d.text('側面図（角度は拡大）',664,61,ink);
      d.arrow(476,y,542,y,blue,3.5);d.rect(544,y-85,12,170,muted);
      d.line(829,68,829,373,green,6);
      for(let j of [0,1])for(let b of [-1,1])if(d.trace||j===p)d.line(556,y,827,y+b*ringD(s,j)*270/L*1.15,j===p?gold:steel,j===p?3:2);
      d.dash(555,y,828,y,wire);d.dim(551,374,828,374,'L = '+L+' mm',wire,17);
      d.text('黒鉛',550,330,muted,18);d.text('直径 '+fmt(D,1)+' mm',678,452,gold,19)
    }}
 }
});

// Each dot is sampled from a diffraction probability density. No path through
// either slit is assigned when both are open.
const sinc=x=>abs(x)<1e-9?1:sin(x)/x;
function detections(s,u){
  const key=[s.p,s.k,s.L,s.d,s.de,u.run].join();
  if(u.data.key===key)return u.data.result;
  const lambda=s.p?.020:500,sep=s.p?s.de:s.d*1000,fringe=1000*lambda*s.L/sep;
  const density=y=>sinc(PI*y/(5*fringe))**2*(s.k===0?cos(PI*y/fringe)**2:1);
  const R=random(841097+u.run*235),pts=[],bins=8192,weights=[0];
  for(let j=0;j<bins;j++)weights.push(weights[j]+density(-10+20*(j+.5)/bins));
  for(let n=0;n<6000;n++){
    const k=countBefore(weights,R()*weights[bins])-1;
    pts.push([20*(k+R())/bins-10,R()])
  }
  u.data.key=key;return u.data.result={pts,fringe,density,lambda,sep}
}
lab('A11','一粒ずつしか送らないと、干渉縞はできない？',[
 c('p','粒子','光子|電子'),c('k','スリット','両方開く|上だけ|下だけ'),r('L','検出面までの距離',.6,2,.1,1.2,'m'),r('d','光子用のスリット間隔',100,400,10,250,'µm'),r('de','電子用のスリット間隔',4,16,.4,10,'nm'),
 action('1個だけ検出',(s,u)=>u.at((floor(u.t*300+.000001)+1)/300)),action('100個追加',(s,u)=>u.at(u.t+1/3)),newTrial
],{
 disable:(s,k)=>k==="d"?!!s.p:k==="de"?!s.p:false,len:20,start:6,pace:1,precision:4,step:1/300,trace:true,restart:true,
 presets:[['一粒から',{},0],['6000個',{},20],['片側を閉じる',{k:1},20],['両方開く',{k:0},20]],
 formula:'明線間隔 Δy ≈ λL/d　　確率密度 ∝ (sin β/β)² cos²α　　α = πdy/(λL), β = α/5',
 note:'遠方の小角近似です。波長は光子500 nm、電子0.020 nmです。幅は間隔の1/5。片側では単スリット回折のみ。検出数を揃え、どちらを通ったかは測定しません。',
 quiz:['一粒ずつ送っても、両方開いて経路を測らなければ？','多数の点が干渉縞をつくる','常に二つの帯だけになる','到着は点として記録されても、確率分布に干渉があります。'],
 task:['同じ間隔で両方を開いた場合の明線間隔を mm で求めよう。',3,'波長とスリット間隔を同じ単位に直してから λL/d を求めます。'],
 run(s,t,u){
   const {pts,fringe,density,lambda,sep}=detections(s,u),n=min(6000,floor(300*t+1e-6)),col=s.p?blue:green;
   return {v:[['検出した数',n,'個'],['粒子の波長',lambda,'nm',3],['実際の間隔',sep,'nm',2],['両方開いたときの縞間隔',fringe,'mm',3]],
    status:!s.k?'白い点が一粒の検出です。蓄積した点の密度と黄色い確率分布を比べましょう。':'片側だけ開けたので、細い干渉縞は消えて単スリットの回折分布になります。',
    draw(d){
      d.text(s.p?'電子源':'光源',70,123,col,18);d.ball(68,224,21,col);
      const o=s.d*.155;
      d.line(199,68,199,389,wire,12);
      for(let j of [-1,1])if(!s.k||s.k===(j<0?1:2)){
        d.line(199,224+j*o-.2*o,199,224+j*o+.2*o,base,14);
        if(d.trace)for(let r=13;r<128;r+=21)d.arc(199,224+j*o,r,-.77,.77,col,1.5)
      }
      d.text('スリット',199,423,wire,18);d.text('配置の模式図',143,39,muted,17);
      d.rect(333,50,278,358,dark,steel,2);
      d.text('検出面',472,24,ink,18);d.text('確率密度',751,24,gold,18);
      d.fade(.79,()=>{for(let j=0;j<n;j++){const [y,q]=pts[j];d.rect(337+268*q,229-y*17.7,1.9,1.9,col,null,0,0)}});
      if(n){const [y,q]=pts[n-1];d.circle(338+268*q,229-y*17.7,n>500?2:5,ink)}
      d.ruler(634,406,634,52,10,1,'',-10,muted,5);d.text('mm',640,436,muted,16);
      if(d.trace)d.path(seq(501,i=>[674+181*density(i/25-10),406-i*354/500]),gold,2.8);
      d.text(n+' 個',469,446,ink,19)
    }}
 }
});
function targets(s,u){
  const key=[s.p,s.E,u.run].join();if(u.data.key===key)return u.data.a;
  const R=random((u.run*33407+73)>>>0),K=1.439964*79/s.E;
  // Uniform incidence by area in a disk, conditional on an encounter within 3000 fm.
  const bins=seq(18,()=>[]),sample=[];
  for(let j=0;j<100000;j++){
    const b=3000*sqrt(R()),fa=s.p?1-(1-(b/100000)**2)**1.5:1,a=2*Math.atan(K*fa/max(1e-12,b));
    if(j<40)sample.push(a);bins[min(17,floor(a/(10*rad)))].push(j)
  }
  u.data.key=key;return u.data.a={bins,sample}
}
lab('A12','ごく少数の大角度散乱から、何が分かる？',[
 c('p','正電荷の分布','小さな原子核|原子全体に分布'),r('E','α粒子のエネルギー',3,8,.5,4,'MeV'),r('a','検出器の中心角',5,175,10,5,'°'),newTrial
],{
 len:10,start:8,pace:1,trace:true,hint:'円周上の検出器を動かすか、棒グラフの角度帯を押す',
 presets:[['前方',{a:5},10],['横方向',{a:95},10],['後方',{a:155},10],['広がった模型',{p:1},10]],
 formula:'点状の核　tan(θ/2) = k(2e)(79e)/(2Eb)　　衝突径数 b が小さいほど散乱角が大きい。',
 note:'金の核から3000 fm以内を通る入射を面積一様に選んだ条件付きの単一散乱模型です。広がった模型は半径10⁵ fmの一様球による小角近似。検出器は全方位の10°幅を集計し、図は投影図です。実際の金箔の透過率ではありません。',
 quiz:['小さな衝突径数でまれに大きく曲がることが示すのは？','正電荷が狭い範囲に集中','正電荷が一様に広がる','強い反発を受けられる領域が小さく集中しています。'],
 task:['90°以上に散乱した粒子が入射数に占める割合を % で求めよう。未入射なら0とする。',3,'該当数を全入射数で割り100を掛けます。'],
 run(s,t,u){
   const {bins,sample}=targets(s,u),n=floor(t*10000),dist=bins.map(a=>countBefore(a,n-1)),far=dist.slice(9).reduce((a,b)=>a+b,0),i=(s.a-5)/10,a=s.a*rad;
   return {v:[['入射数',n,'個'],['検出器の計数',dist[i],'個'],['90°以上',far,'個'],['後方の割合',n?100*far/n:0,'%',6]],
    status:'検出器は '+(s.a-5)+'° から '+(s.a+5)+'° の範囲です。縦軸は少数の散乱も見えるように対数で表示します。',
    draw(d,u){
      const x=224,y=253,P=(b,r=163)=>[x+r*cos(b),y-r*sin(b)];
      d.circle(x,y,163,null,steel,2);
      d.arrow(36,y,193,y,green,4);d.text('α粒子',77,289,green,17);
      d.circle(x,y,s.p?60:7,s.p?hot+'22':hot,hot,2);d.text('金箔',225,299,hot,17);
      if(d.trace)sample.slice(0,n).forEach((b,j)=>d.fade(.55,()=>d.line(x,y,...P((j%2?1:-1)*b),blue,1.7)));
      if(n)for(let j=0;j<18;j++)if(dist[j])d.fade(.36,()=>d.line(x,y,...P((j*10+5)*rad),blue,1.5));
      d.dash(x,y,...P(a),gold);d.arc(x,y,163,-a-5*rad,-a+5*rad,gold,15);
      d.handle(...P(a),(i,j)=>u.set({a:atan2(max(0,y-j),i-x)/rad}),26);d.text('検出器　'+s.a+'°',222,48,gold);
      const z=d.chart(486,91,368,289,0,180,0,5.25,'散乱角 (°)','log₁₀（個数 ＋ 1）',{nx:6,ny:3});
      for(let j=0;j<18;j++){
        const h=z.Y(Math.log10(1+dist[j]));d.rect(z.X(j*10)+1,h,18,380-h,j===i?gold:blue,null,0,0)
      }
      d.zone(486,91,368,289,x=>u.set({a:(x-486)*180/368}));
      d.text('前方',386,443,muted,17);d.text('後方',66,443,muted,17)
    }}
 }
});
const lines=[[410.17,434.05,486.13,656.28],[589,589.59],[404.66,435.83,546.07,576.96,579.07]],gases=['水素','ナトリウム','水銀'];
function band(d,X,y,w,h,lo,hi,absorb,p){
  d.rect(X,y,w,h,dark,steel,1.3,0);
  if(absorb)d.rect(X,y,w,h,d.grad(X,y,X+w,y,seq(81,i=>{
    const l=mix(lo,hi,i/80);
    return 'hsl('+clamp(280-(l-380)*.925,0,280)+',86%,60%)'
  })),null,0,0);
  for(const l of lines[p])if(l>=lo&&l<=hi){
    const x=X+w*(l-lo)/(hi-lo);d.line(x,y+2,x,y+h-2,absorb?dark:waveColor(l),hi-lo>100?3.6:5)
  }
}
lab('A13','連続光の暗い筋と、同じ気体の輝線は重なる？',[
 c('p','吸収する気体','水素|ナトリウム|水銀|未知試料',3),c('q','放電管の気体','水素|ナトリウム|水銀'),r('w','照合カーソル',380,700,.01,486.13,'nm'),
 action('別の試料',(s,u)=>{u.newRun();u.set({p:3})}),action('試料を確認',(s,u)=>u.toast('吸収した気体は '+gases[s.p===3?(u.run+1)%3:s.p]+' です'))
],{
 showTicks:true,hint:'スペクトルにカーソルを置くと、下に前後6 nmを拡大',
 presets:[['ナトリウムの二重線',{p:1,q:1,w:589.3}],['水素と水銀',{p:0,q:2,w:435}],['未知気体',(s,u)=>{u.newRun();u.set({p:3})}]],
 formula:'吸収・放出する光子のエネルギー = E上 − E下 = hc/λ',
 note:'NISTの代表的な可視域の線から一部を選び、吸収の始状態にも原子があると仮定します。色・強度・線幅は説明用です。吸収線の有無や強さは気体の温度や原子の準位分布にも依存します。',
 quiz:['同じ二準位の間で吸収と放出が起こると、波長は？','同じになる','放出の方が長い','どちらの光子も同じエネルギー差を担います。'],
 task:['カーソルの位置の光子エネルギーを eV で求めよう。hc = 1240 eV·nm。',2,'波長を nm にして1240を割ります。'],
 run({p,q,w},t,u){
   const k=p===3?(u.run+1)%3:p,find=i=>lines[i].reduce((a,b)=>abs(a-w)<abs(b-w)?a:b);
   return {v:[['最寄りの吸収線',find(k),'nm'],['最寄りの輝線',find(q),'nm'],['光子エネルギー',hc/w,'eV',3]],
    status:k===q?'すべての線の位置がそろいました。未知試料なら「試料を確認」で確かめましょう。':'合わない線があります。放電管を取り替えてみましょう。',
    draw(d,u){
      const x=151,W=679,X=x+W*(w-380)/320;
      d.text('連続光 → 気体 → 分光器',155,34,ink,18,'left');d.text('照合　'+fmt(w,2)+' nm',834,34,gold,18,'right');
      for(let j=0;j<2;j++){
        const y=64+76*j;
        d.text(j?'輝線':'吸収線',84,y+29,wire,18);band(d,x,y,W,58,380,700,!j,j?q:k);
        d.text(j?'輝線':'吸収線',84,333+j*57,muted,16);
        band(d,x,311+j*57,W,43,w-6,w+6,!j,j?q:k)
      }
      d.line(X,54,X,205,ink,2.5);d.zone(x,52,W,152,i=>u.set({w:380+(i-x)/W*320}));
      d.ruler(x,211,x+W,211,700,10,'nm',380,muted,4);d.text('拡大',85,283,gold,18);
      d.text(fmt(w-6,2)+' nm',x,282,ink,18,'left');d.text(fmt(w+6,2)+' nm',x+W,282,ink,18,'right');
      d.dash(x+W/2,294,x+W/2,420,ink);d.text(fmt(w,2)+' nm',x+W/2,450,gold,19)
    }}
 }
});

const nuclides=[
  ['²¹⁰Po','²⁰⁶Pb',84,126,-2,-2,'ヘリウム原子核','陽子2個と中性子2個が出ます。'],
  ['¹⁴C','¹⁴N',6,8,1,-1,'電子と反電子ニュートリノ','中性子1個が陽子に変わります。'],
  ['¹¹C','¹¹B',6,5,-1,1,'陽電子と電子ニュートリノ','陽子1個が中性子に変わります。'],
  ['⁶⁰Ni*','⁶⁰Ni',28,32,0,0,'γ線（光子）','同じ核種のまま、励起状態から低い準位へ移ります。']
];
lab('A14','核図表のどちらへ進む？　位置が同じ壊変もある？',[
 c('p','変化の種類','α壊変|β⁻壊変|β⁺壊変|γ放出'),c('after','比べる状態','変化の前|変化の後|重ねる',2)
],{
 vec:true,axes:['中性子数の変化','陽子数の変化'],presets:[['α 壊変',{p:0,after:2}],['β⁻ 壊変',{p:1,after:2}],['β⁺ では',{p:2,after:2}],['γ 放出',{p:3,after:2}]],
 formula:'質量数 A = 陽子数 Z + 中性子数 N　　β⁻ では Z が1増え、β⁺ では1減る。',
 note:'横軸は中性子数、縦軸は陽子数。近くのマス目は数の読み取り用で、全ての組が安定に存在するという意味はありません。星印は励起状態です。放出される粒子も含めると電荷と核子数が保存されます。',
 quiz:['質量数が変わらず、陽子数が1増えるのは？','β⁻壊変',['β⁺壊変','γ放出'],'中性子が陽子に変わり、電子と反電子ニュートリノを放出します。'],
 task:['変化前の数から、変化後の質量数を求めよう。',2,'前の陽子数と中性子数を足します。α壊変でだけ4小さくなります。'],
 run({p,after}){
   const [a,b,Z,N,dz,dn,part,ex]=nuclides[p];
   return {v:[['変化前の陽子数',Z,'個'],['変化前の中性子数',N,'個'],['変化後の質量数',Z+N+dz+dn,''],['陽子数の変化',dz,'個']],
    extra:[['中性子数の変化',dn,'個']],
    status:after===0?'変化前の核です。陽子数と中性子数がどう変わるか予想しましょう。':ex,
    draw(d){
      const P=(x,y)=>[302+63*x,213-63*y];
      for(let i=-3;i<=2;i++){
        for(let j=-3;j<=2;j++)d.rect(P(i,j)[0]-30,P(i,j)[1]-30,60,60,base,grid,1);
        d.text(N+i,P(i,0)[0],462,muted,16);d.text(Z+i,59,P(0,i)[1],muted,16)
      }
      d.text('陽子数 Z ↑',106,28,ink,18);d.text('中性子数 N →',557,461,ink,18);
      if(after!==1)d.rect(272,183,60,60,blue+'48',blue,3);
      const [x,y]=P(dn,dz);
      if(after!==0)d.rect(x-26,y-26,52,52,hot+'3b',hot,3);
      if(after===2&&p<3)d.vec(302+dn*16,213-dz*16,x-dn*16,y+dz*16,gold,4);
      if(after!==1)d.text(a,302,213,blue,17);
      if(after!==0&&(p<3||after===1))d.text(b,x,y,hot,17);
      d.text('変化の前',687,57,blue);d.text(a+'　Z = '+Z+'　N = '+N,687,97,ink,20);
      if(after!==0){
        if(p<3){
          d.text('陽子  '+(dz>0?'+':'')+dz,608,186,gold,21);d.text('中性子  '+(dn>0?'+':'')+dn,775,186,gold,21)
        }else{
          d.line(602,149,747,149,blue,3);d.line(602,231,747,231,hot,3);d.arrow(642,156,642,225,green,3);beam(d,668,168,789,205,6,gold,7)
        }
        d.text('放出　'+part,688,266,gold,19,'center',368);
        d.text('変化の後',687,338,hot);d.text(b+'　Z = '+(Z+dz)+'　N = '+(N+dn),688,381,ink,20)
      }
    }}
 }
});
function events(rate,seed,maxT){
  const R=random(seed),times=[];let t=0;
  if(rate>0)while((t-=log(1-R())/rate)<=maxT)times.push(t);
  return times
}
lab('A15','線源を置かなくても計数される分をどう取り除く？',[
 r('T','測定時間',5,120,5,20,'s'),r('S','線源のみの平均計数率',0,12,.5,4,'回/s'),r('B','背景の平均計数率',.2,5,.2,1,'回/s'),c('p','検出器の表示','両方|線源あり|背景だけ'),newTrial,
 action('別の測定を最後まで',(s,u)=>{u.newRun();u.at(s.T,false)})
],{
 len:s=>s.T,pace:s=>s.T/10,start:20,trace:true,axes:['時刻','差引計数率'],
 presets:[['短く5秒',{T:5},5],['長く120秒',{T:120},120],['背景のみ',{S:0},20]],
 formula:'差引計数率 = (N有 − N無)/t　　差の標準偏差の推定値 ≈ √(N有 + N無)/t',
 note:'線源あり、背景だけの2回の測定を同じ時間で並行表示します。定常ポアソン過程で独立に発生させる模型です。差し引きが負になる場合も残します。測定開始時は未測定です。',
 quiz:['同じ平均計数率で測定時間を4倍にすると、計数率の標準偏差は？','約半分','約4倍','計数の標準偏差は時間の平方根に比例するため、計数率では逆になります。'],
 task:['背景を差し引いた1秒あたりの計数を求めよう。',2,'2回の計数の差を測定した時間で割ります。'],
 run({T,S,B,p},t,u){
   const k=[S,B,u.run].join();
   if(k!==u.data.key)Object.assign(u.data,{key:k,a:events(S+B,u.run*135791+114,120),b:events(B,u.run*24937+991,120)});
   const {a,b}=u.data,n=countBefore(a,t),m=countBefore(b,t);
   return {v:[['線源あり',n,'回'],['背景だけ',m,'回'],['差引計数率',t?(n-m)/t:'未測定','回/s',4],['標準偏差の推定',t?sqrt(n+m)/t:'未測定','回/s',4]],
    extra:[['試行番号',u.run,'']],
    status:!t?'測定を開始しましょう。':n<m?'背景の方が多い測定です。偶然で差が負になることもあります。':'同じ測定時間での差を取ります。再測定して数値のばらつきを比べましょう。',
    draw(d){
      const z=d.chart(101,224,724,201,0,T,0,max(5,Math.ceil((B+S)*T*1.3)),'経過時間 (s)','累積計数（回）');
      for(let j=0;j<2;j++)if(!p||p===j+1){
        const col=j?blue:gold,arr=j?b:a,v=j?m:n,Y=52+j*76;
        d.text(j?'背景だけ':'線源あり',91,Y,col,18);
        d.rect(162,Y-27,548,54,dark,steel);
        const lo=countBefore(arr,t-4);
        for(let k=lo;k<v;k++){
          const x=173+(4+arr[k]-t)*131;d.line(x,Y+18,x,Y-18,col,1.7)
        }
        d.text(v+' 回',798,Y,col,21);
        if(t-arr[v-1]<.058)d.ball(735,Y,14,col);
        if(d.trace)d.dashed(()=>z.plot(x=>(j?B:B+S)*x,col,1.4));
        z.plot(q=>countBefore(arr,q),col,3,0,t,300);z.point(t,v,col)
      }
      d.text('直近4秒のパルス',409,179,muted,16);d.text('破線は平均',797,198,muted,17)
    }}
 }
});
lab('A16','磁場や電場を逆にすると、どの放射線が曲がる？',[
 c('p','真空中の場','磁場|電場|なし'),c('h','場の向き','正|逆'),r('B','磁束密度',.1,2,.1,1.6,'mT'),r('E','電場の強さ',.02,.5,.02,.4,'MV/m'),
 r('P','β⁻線の運動量',.3,1.5,.05,.6,'MeV/c'),r('A','α線の運動量',130,270,5,195,'MeV/c'),action('向きを反転',(s,u)=>u.set({h:1-s.h}))
],{
 vec:true,trace:true,disable:(s,k)=>k==='E'&&s.p!==1||k==='B'&&s.p!==0||k==='h'&&s.p===2,
 presets:[['手前向きの磁場',{p:0,h:0}],['上向きの電場',{p:1,h:0}],['何もかけない',{p:2}]],
 formula:'磁場　r = p/(|q|B)　　電場　dp/dt = qE　　γ線は電荷0',
 note:'入射方向は右、正の磁場は手前、正の電場は上。長さ35 cmの一様な場での単一粒子の軌道を示します。電場では相対論的運動量を用い、散乱・エネルギー損失を無視します。下の拡大図だけα線の縦の倍率を変えます。',
 quiz:['磁場を強くしても経路が変わらないのは？','γ線',['α線','β⁻線'],'γ線は電荷を持たないので、真空中で磁場のローレンツ力を受けません。'],
 task:['上向きを正に取り、検出面におけるα線とβ⁻線の位置の差の大きさを mm で求めよう。',3,'二つの変位を符号込みで引き、その絶対値をとります。'],
 run({p,h,B,E,P,A}){
   const sign=h?-1:1,paths=[A,P,1].map((m,j)=>{
     const q=[2,-1,0][j]*sign,K=-q*B*.299792458/m,energy=hypot(m,[3727.38,.511,0][j]);
     return x=>!q||p===2?0:p===0?K*x*x/(1+sqrt(1-(K*x)**2)):energy/(q*E)*2*Math.sinh(.5*q*E*x/m)**2
   }),D=paths.map(y=>1000*y(.35));
   return {v:[...D.map((a,j)=>[kindNames[j]+'の変位',a,'mm',4]),['位置の差',abs(D[0]-D[1]),'mm',4]],
    status:p===2?'すべて直進します。場をかけて比べましょう。':'α線は'+(D[0]>0?'上':'下')+'向き、β⁻線は'+(D[1]>0?'上':'下')+'向きです。γ線はそのまま直進します。',
    draw(d){
      const K=135/max(.076,abs(D[1])*.001),X=f=>118+616*f,y=184;
      d.rect(118,36,616,295,base,steel);
      if(p<2)for(let j=0;j<7;j++){
        if(p) d.vec(157+90*j,y+91*sign,157+90*j,y-91*sign,steel,2);
        else if(d.vectors)for(let k of [76,183,292]){
          const x=157+90*j;d.circle(x,k,10,null,steel,1.6);
          if(sign>0)d.circle(x,k,3,steel);else for(let b of [-1,1])d.line(x-5,k-b*5,x+5,k+b*5,steel,1.6)
        }
      }
      d.arrow(27,y,113,y,wire,3);d.text('入射',63,154,wire,16);
      for(let j of [0,1,2]){
        const col=trackCols[j],Y=f=>y-paths[j](f*.35)*K;
        const line=()=>d.path(seq(101,i=>[X(i/100),Y(i/100)]),col,j===0?4:3);
        if(j===2)d.dashed(line,7);else if(j===1&&p===2)d.dashed(line,21);else line();
        d.text(kindNames[j],811,p===2?y+(j-1)*40:j===2?y:y-Math.sign(D[j])*max(39,abs(Y(1)-y)),col,18)
      }
      d.scaleText('35 cm',425,350,muted,16);
      if(d.trace){
        d.dash(117,411,735,411,muted);
        d.path(seq(101,i=>[X(i/100),411-paths[0](.0035*i)*32/max(.0001,abs(D[0])*.001)]),gold,3.2);
        d.text('α線',70,410,gold);d.text('縦を拡大　'+fmt(D[0],4)+' mm',833,461,gold,17,'right')
      }
    }}
 }
});

const kB=1.380649e-23,SB=5.670374419e-8;
function black(T,w){
  if(w<=0)return 0;
  const L=w*1e-9;
  return 2*PI*h*c0*c0*1e-9/(L**5*Math.expm1(h*c0/(L*kB*T)))
}
const peak=T=>2897771.96/T;
lab('A17','温度を上げると黒体放射の山と面積はどう変わる？',[
 r('T','観察する黒体',1000,8500,50,5700,'K'),r('B','比較する黒体',1000,8500,50,3500,'K'),c('p','縦軸の尺度','同じ尺度|各ピークを1に'),r('w','波長カーソル',100,5000,5,510,'nm')
],{
 hint:'曲線上にカーソルを置き、同じ波長での放射強度を比べる',trace:true,axes:['絶対温度の4乗','全放射発散度'],
 presets:[['温度を2倍に',{T:5000,B:2500,p:0}],['形だけ比べる',{p:1}],['可視域へ',{T:6500,B:1900,p:0}]],
 formula:'λ最大 T ≈ 2.898×10⁶ nm·K　　全放射発散度 M = σT⁴',
 note:'波長ごとの放射発散度をプランクの式で計算しています。全放射発散度は画面外の長波長側も含む積分です。「各ピークを1に」では面積で総放射を比較できません。可視域の色は目安です。',
 quiz:['絶対温度を2倍にすると、単位面積から出る全放射の仕事率は？','16倍',['2倍','4倍'],'ステファン・ボルツマンの法則では絶対温度の4乗に比例します。'],
 task:['放射が最も強い波長を nm で求めよう。',0,'ウィーンの変位則から、2.898×10⁶ を絶対温度で割ります。'],
 run({T,B,p,w}){
   const m=max(black(T,peak(T)),black(B,peak(B))),F=t=>l=>black(t,l)/(p?black(t,peak(t)):m),R=(T/B)**4;
   return {v:[['山の波長',peak(T),'nm',1],['全放射発散度',SB*T**4/1e6,'MW/m²',4],['全放射の比',R,'倍',4],['選んだ波長での強度',black(T,w),'W/(m²·nm)',2]],
    extra:[['絶対温度の4乗',T**4,'K⁴',6],['比較側の強度',black(B,w),'W/(m²·nm)',2]],
    status:p?'高さをそろえた表示です。高温側は、より短い波長でピークを迎えます。':'全波長の放射発散度は、比較側の '+fmt(R,4)+' 倍です。',
    draw(d,u){
      const z=d.chart(87,77,753,274,0,5000,0,1.05,'波長 (nm)',p?'各ピークで規格化':'放射強度（共通の尺度）',{nx:5,ny:3});
      if(d.trace){
        d.fade(.19,()=>d.rect(z.X(380),77,z.X(780)-z.X(380),274,d.grad(z.X(380),0,z.X(780),0,[lilac,blue,green,gold,hot])));
        d.text('可視域',z.X(580),371,ink,16)
      }
      for(const [t,col] of [[B,blue],[T,gold]]){
        z.area(F(t),2,5000,col+'18');z.plot(F(t),col,3.2,2,5000,560);z.point(peak(t),F(t)(peak(t)),col);z.mark(w,F(t)(w),col)
      }
      d.text(T+' K',521,44,gold,20);d.text(B+' K',702,44,blue,20);
      d.zone(87,77,753,274,x=>u.set({w:(x-87)*5000/753}));
      d.bar(93,437,340,15,min(R,1),'全放射',gold,fmt(SB*T**4/1e6,3)+' MW/m²');
      d.bar(504,437,340,15,min(1/R,1),'比較',blue,fmt(SB*B**4/1e6,3)+' MW/m²')
    }}
 }
});
// Equally spaced kinetic-energy losses in the grid gap. Average over
// slightly different incident kinetic energies to soften the current minima.
function hertz(U,gap,V){
  let sum=0,m=0;
  for(let i=-12;i<=12;i++){
    const k=exp(-.5*(i/4)**2),x=max(0,U+.05*i),r=x%gap;
    sum+=k*clamp((r-V+.2)/.4);m+=k
  }
  return sum/m*sqrt(max(0,U)/30)
}
lab('A18','電子が原子にエネルギーを渡すと、集電電流に何が起きる？',[
 r('U','加速電圧',0,30,.05,10.3,'V'),r('V','グリッド後の逆電圧',.6,1.5,.1,1,'V'),c('p','気体モデル','水銀の例|仮想気体'),r('g','仮想気体の励起エネルギー',3,7,.1,6,'eV'),
 r('a','カーソル A',0,30,.05,5.4,'V'),r('b','カーソル B',0,30,.05,10.3,'V')
],{
 trace:true,disable:(s,k)=>k==='g'&&!s.p,hint:'グラフを押して電圧を設定。下の2つの丸を引き、隣の谷まで測る',
 presets:[['初回の衝突前',{p:0,U:4.5}],['衝突の直後',{p:0,U:5.1}],['電流が戻る',{p:0,U:8.8}]],
 formula:'電子が得るエネルギー = eU　　隣接する電流の谷の間隔 ΔU ≈ ΔE/e',
 note:'水銀の約4.9 eVの励起を参考にした一準位模型です。一様な加速と、しきい値で毎回決まったエネルギーを失う衝突を仮定し、電流はエネルギー分布でならしています。接触電位差や衝突確率は扱いません。',
 quiz:['隣り合う谷がほぼ等間隔に並ぶ理由は？','衝突で決まったエネルギーを失う','毎回同じ速さを失う','電子が原子を同じ準位に励起するたびに、決まった量のエネルギーが必要です。'],
 task:['AとBを隣り合う谷に置いたとき、読みから励起エネルギーを eV で推定しよう。',3,'1個の電子が1 Vで得るエネルギーは1 eVです。2本のカーソルの電圧差を使います。'],
 run({U,V,p,g,a,b}){
   const gap=p?g:4.9,n=floor((U+1e-8)/gap),K=max(0,U-n*gap),F=x=>hertz(x,gap,V);
   return {v:[['非弾性衝突',n,'回'],['網の直前の運動エネルギー',K,'eV'],['集電電流',F(U),'相対値',3],['谷からの推定値',abs(b-a),'eV']],
    status:K<V?'代表の電子は逆電圧に打ち勝てず、集電極に届きません。':'衝突後に十分加速され、代表の電子は集電極に届きます。',
    draw(d,u){
      d.rect(67,39,763,130,dark,steel,2,33);d.line(115,60,115,150,hot,11);d.line(776,58,776,151,blue,9);d.dashed(()=>d.line(678,56,678,151,wire,5),6);
      d.text('陰極',116,20,hot,17);d.text('グリッド',667,19,wire,17);d.text('集電極',791,20,blue,17);
      d.arrow(138,108,669,108,green,2.5);
      for(let j=1;j<=n;j++){
        const x=139+530*j*gap/U;d.ball(x,108,11,gold);beam(d,x,90,x+17,60,3,lilac,3)
      }
      if(K<V)d.path([[678,108],[717,108],[717,131],[650,131]],hot,2.6);else d.arrow(678,108,768,108,green,3.2);
      electron(d,K<V?659:758,K<V?131:108,9);
      const z=d.chart(91,231,730,158,0,30,0,1,'加速電圧 (V)','集電電流（相対値）',{ny:2,nx:6});
      z.plot(F,green,3,0,30,600);z.mark(U,F(U),ink);
      d.zone(91,231,730,158,i=>u.set({U:30*(i-91)/730}));
      for(const [key,v,col] of [['a',a,gold],['b',b,blue]]){
        const x=z.X(v);d.dash(x,231,x,431,col);d.circle(x,440,17,base,col);d.text(key.toUpperCase(),x,440,col,18);
        d.handle(x,440,i=>u.set({[key]:30*(i-91)/730}))
      }
      if(d.trace){
        d.text('黄の点は非弾性衝突、縦線は励起電圧の整数倍',804,203,gold,16,'right',399);
        for(let k=1;k*gap<30;k++)d.dash(z.X(k*gap),232,z.X(k*gap),389,gold+'88',1.5,5)
      }
    }}
 }
});
lab('A19','水素原子を電離させるには、あと何 eV 必要？',[
 r('n','初めの主量子数',1,8,1,2),r('m','遷移先の候補',2,20,1,5),c('p','遷移先','束縛された準位|電離限界'),action('一段上げる',(s,u)=>u.set({n:s.n+1,m:max(s.m,s.n+2)}))
],{
 trace:true,vec:true,disable:(s,k)=>s.p&&k==='m',
 adjust(s,k){if(s.m<=s.n)s.m=s.n+1},
 presets:[['基底状態から',{n:1,m:2,p:0}],['バルマー系列',{n:2,m:7,p:0}],['電離限界へ',{n:2,p:1}]],
 formula:'Eₙ = −13.6/n² eV　　電離に必要なエネルギー = 0 − Eₙ　　ΔE = hc/λ',
 note:'孤立した水素原子の準位の近似です。左は同一のエネルギー尺度、右は選んだ始状態から電離限界までを拡大した図です。微細構造や遷移確率は省きます。',
 quiz:['主量子数が大きいほど隣り合う準位の間隔は？','狭くなる','広くなる','エネルギーが下から0 eVに近づきます。'],
 task:['選んだ始状態の水素を電離するために必要なエネルギーを求めよう。',1,'電離限界のエネルギーを0 eVにとります。'],
 run({n,m,p}){
   const E=n=>-13.6/(n*n),A=E(n),B=p?0:E(m),D=B-A;
   return {v:[['始状態',A,'eV',4],['電離エネルギー',-A,'eV',4],['今回の吸収',D,'eV',5],['吸収波長',hc/D,'nm',2]],
    extra:[['系列限界の波長',hc/(-A),'nm',2]],
    status:p?'この波長より短い光なら電離に必要なエネルギーを超えます。':'準位 '+m+' の状態に移った後は、あと '+fmt(-B,4)+' eV で電離します。',
    draw(d){
      for(let j of [0,1]){
        const x=j?577:127,Y=E=>78-E*327/(j?-A:13.6);
        d.text(j?'始状態から上を拡大':'水素原子の全体図',x+107,34,ink,19);
        d.line(x-32,78,x+247,78,hot,2.9);d.scaleText('0 eV',x-42,78,hot,17,'right');
        for(let k=20;k>=(j?n:1);k--)if(d.trace||k===n||!p&&k===m){
          const y=Y(E(k)),col=k===n?gold:!p&&k===m?green:steel;
          d.line(x-32,y,x+247,y,col,k===n||!p&&k===m?3.7:1.75);
          if((!j&&k<=3)||(j&&k===n))d.text('n = '+k,x-42,y,col,16,'right')
        }
        d.vec(x+82,Y(A),x+82,Y(B),green,4.5);
        d.vec(x+203,Y(A),x+203,Y(0),hot,3);
        electron(d,x+9,Y(A),9,gold)
      }
      d.text('今の準位',173,456,gold,19);d.text('吸収による遷移',441,456,green,19);d.text('電離に必要な差',745,456,hot,19)
    }}
 }
});

lab('A20','残存割合の同じ測定誤差は、古い試料ほど何年分になる？',[
 r('f','初期値に対する残存割合',.5,100,.5,25,'%'),r('err','割合の誤差幅（±）',0,10,.25,2,'ポイント'),
 action('さらに半分にする',(s,u)=>u.set({f:s.f/2}))
],{
 trace:true,hint:'減衰曲線の上を押すと、その年代に対応する残存割合に変更',axes:['経過した半減期','推定年代'],
 presets:[['半減期1回',{f:50}],['半減期3回',{f:12.5}],['残りわずか',{f:3,err:2}]],
 formula:'残存割合 f = 2^(−t/T)　　t = T log₂(1/f)　　T = 5730 年',
 note:'炭素14の半減期を5730年とし、初めの同位体比が既知で、その後は外部と炭素を交換しない模型です。初期値の時代変化や暦年較正は省いています。25%に±2ポイントなら23〜27%です。',
 quiz:['同じ±1ポイントの測定誤差があるとき、推定年の幅が広いのは？','残存割合が小さい試料','残存割合が大きい試料','古いほど同じ時間に減る量が少なくなるためです。'],
 task:['現在の残存割合から、推定される経過年数を求めよう。',0,'百分率を0〜1の割合に直し、半減期の何倍かを対数で求めます。'],
 run({f,err}){
   const T=5730,F=x=>T*Math.log2(100/x),t=F(f),a=F(min(100,f+err)),b=f>err?F(f-err):null;
   return {v:[['推定年代',t,'年前',0],['新しい側の限界',a,'年前',0],['古い側の限界',b??'上限なし','年前',0],['経過した半減期',t/T,'回',3]],
    status:b===null?'誤差範囲に0%が含まれるため、この模型では古い側に上限を決められません。':'誤差を考えると '+fmt(a,0)+' 年前から '+fmt(b,0)+' 年前までです。中央の推定値に対して左右対称とは限りません。',
    draw(d,u){
      const X=max(8,Math.ceil((b||t)/T)),z=d.chart(85,79,734,270,0,X,0,100,'半減期の回数','残存割合 (%)',{nx:X}),y=z.Y(f);
      const l=z.X(a/T),r=b?z.X(b/T):819;
      if(d.trace){
        d.rect(85,z.Y(min(f+err,100)),734,z.Y(max(0,f-err))-z.Y(min(f+err,100)),blue+'35',null,0,0);
        d.rect(l,79,r-l,270,gold+'30',null,0,0);
        d.line(l,79,l,349,gold,1.8);if(b)d.line(r,79,r,349,gold,1.8)
      }
      z.plot(q=>100*2**(-q),blue,3.6);z.mark(t/T,f,ink);
      d.dash(85,y,z.X(t/T),y,wire);
      d.zone(85,79,734,270,x=>u.set({f:100*2**(-(x-85)*X/734)}));
      d.text('測定誤差',530,52,blue,18);d.text('推定年代の幅',715,52,gold,18);
      d.text(fmt(a,0)+' 年前',172,433,gold);d.line(278,433,627,433,steel,3);
      d.circle(mix(278,627,(t-a)/((b||X*T)-a||1)),433,7,ink);
      d.text(b?fmt(b,0)+' 年前':'上限なし',732,433,gold)
    }}
 }
});
function daughters(s){
  const l=Math.LN2/s.a,m=Math.LN2/s.b,peak=l===m?1/l:log(m/l)/(m-l),
   A=x=>s.N*exp(-l*x),B=x=>l===m?s.N*l*x*exp(-l*x):s.N*l*(exp(-l*x)-exp(-m*x))/(m-l);
  return {l,m,peak,A,B}
}
lab('A21','親核種は減り続けるのに、娘核種が途中まで増えるのはなぜ？',[
 r('a','親核種の半減期',1,15,.5,4,'日'),r('b','娘核種の半減期',1,15,.5,8,'日'),r('N','初めの親核種の数',100,2000,100,1000,'個'),
 action('娘核種が最も多い瞬間',(s,u)=>u.at(daughters(s).peak))
],{
 len:s=>5*max(s.a,s.b),timeUnit:'日',pace:s=>.36*max(s.a,s.b),start:5,trace:true,
 presets:[['親が先に減る',{a:2,b:10}],['娘がすぐに壊変',{a:10,b:2}],['同じ半減期',{a:5,b:5}]],
 formula:'dN娘/dt = λ親N親 − λ娘N娘　　λ = ln 2 / T',
 note:'親→娘→安定核へ分岐なしで順に壊変する例で、各個数は連続的な期待値です。二つの半減期が等しい場合も同じ微分方程式の極限解を使います。初めに娘核種はありません。',
 quiz:['娘核種の個数が最大になる瞬間は？','生成率と壊変率が等しい','親と娘の個数が必ず等しい','増える速さと減る速さの差がゼロになる瞬間です。'],
 task:['現在の娘核種の個数の変化率を求めよう。増える向きを正とする。',3,'親の壊変率が娘の生成率です。そこから娘の壊変率を引きます。'],
 run(s,t){
   const {A,B,l,m,peak}=daughters(s),a=A(t),b=B(t),D=l*a-m*b;
   return {v:[['親核種',a,'個'],['娘核種',b,'個'],['安定核',max(0,s.N-a-b),'個'],['娘の変化率',abs(D)<1e-9?0:D,'個/日',4]],
    extra:[['娘の生成率',l*a,'個/日',5],['娘の壊変率',m*b,'個/日',5],['ピーク時刻',peak,'日',4]],
    status:abs(D)<1e-9?'生成と壊変の速さが等しく、娘核種の数が最大です。':D>0?'生成が壊変を上回り、娘核種はまだ増えています。':'壊変が生成を上回り、娘核種が減り始めました。',
    draw(d,u){
      const z=d.chart(85,80,470,280,0,u.duration,0,s.N,'経過日数','個数（期待値）',{nx:5});
      for(const [F,col] of [[A,blue],[B,gold],[x=>s.N-A(x)-B(x),green]]){
        if(d.trace)d.fade(.45,()=>z.plot(F,col));z.plot(F,col,3.4,0,t);z.point(t,F(t),col)
      }
      d.dash(z.X(t),80,z.X(t),360,wire);z.point(peak,B(peak),gold,5);
      const M=max(l*a,m*b,1);
      d.bar(600,139,243,18,l*a/M,'娘の生成',blue);
      d.bar(600,247,243,18,m*b/M,'娘の壊変',hot);
      d.text(fmt(l*a)+' 個/日',719,180,blue,17);d.text(fmt(m*b)+' 個/日',719,289,hot,17);
      d.text('同時刻の比',721,81,muted,17);
      d.text(abs(D)<1e-9?'生成 ＝ 壊変':D>0?'生成 ＞ 壊変':'生成 ＜ 壊変',721,352,gold,23);
      d.text('親核種',152,441,blue);d.text('娘核種',341,441,gold);d.text('安定核',541,441,green)
    }}
 }
});
lab('A22','静止した電子と陽電子から、光子が1個だけ出ることはできる？',[
 r('a','光子の放出角',-180,180,1,25,'°'),c('p','着目する量','運動量|エネルギー'),
 action('対消滅させる',(s,u)=>u.at(0,true))
],{
 len:1.5,pace:.32,start:1.08,timeUnit:'ns',vec:true,trace:true,hint:'破線の円周をドラッグして、2個の光子の放出方向を回す',
 presets:[['直前',{},0],['直後',{},.27],['上下へ',{a:90},1.2],['左右へ',{a:0},1.2]],
 formula:'光子1個の E = mₑc²　　|p| = E/c　　p₁ + p₂ = 0（ベクトル和）',
 note:'重心系で対が静止した状態からの2光子対消滅を選び、束縛エネルギーは無視します。観察用に直前の状態を0.2 nsまで保って表示し、その後は光速で進めます。光の波線は波長を表しません。',
 quiz:['周囲とエネルギーや運動量をやり取りしないとき、光子が1個だけでは？','運動量を保存できない','エネルギーを必ず保存できない','エネルギーをもつ光子1個の運動量はゼロになりません。'],
 task:['対の静止エネルギーの合計から、発生する光子1個のエネルギーを求めよう。',1,'運動量の大きさが等しく逆向きなので、エネルギーも2等分されます。'],
 run({a,p},t){
   const E=c0*c0/em/1000,A=a*rad,L=max(0,t-.2)*c0*1e-7,after=t>=.2;
   return {v:[['対の静止エネルギー',E*2,'keV',3],['光子1個のエネルギー',E,'keV',3],['運動量の合計',0,'keV/c'],['光子の進んだ距離',L,'cm',2]],
    status:!after?'電子と陽電子の全運動量がゼロの状態です。':p?'対の静止エネルギーが等しいエネルギーの2個の光子に変わります。':'光子がどの方向へ出ても、2つの運動量は打ち消し合います。',
    draw(d,u){
      const P=(q,x=251,y=234)=>[x+q*cos(A),y-q*sin(A)];
      if(d.trace)d.dashed(()=>d.circle(251,234,191,null,steel,2));
      d.zone(49,30,404,406,(i,j)=>u.set({a:atan2(234-j,i-251)/rad}));
      if(!after){
        electron(d,225,234,24,blue);electron(d,277,234,24,hot,1);
        d.text('電子',172,305,blue);d.text('陽電子',347,305,hot)
      }else{
        for(let h of [-1,1]){
          const col=h===1?gold:cyan;
          d.line(...P(0),...P(h*L*4.85),steel,1.6);
          if(L>5)beam(d,...P(h*(L-5)*4.85),...P(L*h*4.85),4,col,3);
          d.ball(...P(h*L*4.85),8,col);d.vec(...P(h*10),...P(h*109),col,3.7)
        }
        d.text('互いに 180°',260,462,ink,19)
      }
      if(!p){
        d.text('運動量のベクトル和',677,66);
        const v=103,x=661,y=224,S=[-sin(A)*9,-cos(A)*9];
        if(after){
          for(let k of [-1,1])d.arrow(...P(-k*v,x+k*S[0],y+k*S[1]),...P(k*v,x+k*S[0],y+k*S[1]),k>0?gold:cyan,5)
        }else d.circle(x,y,7,ink);
        d.text('合計は 0',667,394,green,22)
      }else{
        d.text('エネルギーの内訳',668,66);
        d.bar(514,156,306,29,1,'消滅前の対',wire);
        d.bar(514,260,306,25,.5,'光子 1',gold);d.bar(514,345,306,25,.5,'光子 2',cyan)
      }
    }}
 }
});

})();
