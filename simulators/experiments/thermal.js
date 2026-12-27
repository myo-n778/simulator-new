/* 熱力学　熱量・熱の移動・気体・熱機関 */
(() => {
'use strict';
const {lab,r,c,action,seq,fmt,solve,random,clamp,mix,V,ink,muted,grid,base,blue,hot,gold,green,pink,lilac,cyan,wire,dark,steel,
  sin,cos,tan,asin,acos,atan2,sqrt,hypot,abs,min,max,exp,log,floor,round,pow,PI,tau,rad,g}=Lab;

const R=8.314,Cw=4.2,K=273.15,heat=T=>'hsl('+clamp(209-(T-10)*2.65,6,225)+' 80% 65%)';
function thermo(d,x,y,h,T,lo=0,hi=100,col=hot){
  const yT=y+h*(1-clamp((T-lo)/(hi-lo)));
  d.rect(x-8,y-8,16,h+27,'#132b42',wire,2,8);d.rect(x-4,yT,8,y+h+13-yT,col,null,0,3);
  d.circle(x,y+h+11,13,col,wire,2);
  for(let i=0;i<=20;i++){
    const Y=y+h*(1-i/20);d.line(x+9,Y,x+(i%5?15:23),Y,muted);
    if(i%5===0)d.text(fmt(mix(lo,hi,i/20),1),x+30,Y,muted,16,'left')
  }
  d.text('℃',x,y-29,ink,16)
}
function tank(d,x,y,w,h,f=.63,col=blue){
  d.rect(x+3,y+(1-f)*h,w-6,h*f,col+'4d',null,0,3);
  d.line(x+3,y+(1-f)*h,x+w-3,y+(1-f)*h,col,2.5);
  d.path([[x,y],[x,y+h],[x+w,y+h],[x+w,y]],wire,4);
  for(let i=1;i<9;i++)d.line(x+1,y+h*i/9,x+12+(i%3?0:10),y+h*i/9,muted,1.7)
}
function heatArrows(d,x,y,w,f,col=hot){
  for(let i=0;i<5;i++)d.arrow(x+i*w/4,y,x+i*w/4,y-f,col,3)
}
function molecules(d,x,y,w,h,n,t,T=300,col=blue,seed=18){
  const rng=random(seed),v=sqrt(T/300)*88,fold=(z,a)=>a-abs(z%(2*a)-a);
  for(let i=0;i<n;i++){
    const a=tau*rng(),speed=v*(.6+.8*rng());
    const u=x+5+fold(w*rng()+t*speed*(cos(a)+2),w-10),v0=y+5+fold(h*rng()+t*speed*(sin(a)+2),h-10);
    d.circle(u,v0,n>65?2.7:4,col)
  }
}
function piston(d,x,y,w,h,f,T,t,lock=false,n=42){
  const level=y+(1-f)*h,C=heat(T-260);
  d.rect(x+2,level,w-4,f*h,C.replace(')', ' / 12%)'),null,0,1);
  molecules(d,x+1,level+4,w-2,max(14,f*h-6),n,t,T,C);
  d.path([[x,y],[x,y+h],[x+w,y+h],[x+w,y]],wire,4);
  d.rect(x+3,level-11,w-6,15,lock?'#789ab5':gold,wire,2,3);
  d.line(x+w/2,level-12,x+w/2,level-47,wire,11);
  d.line(x+w/2-37,level-48,x+w/2+37,level-48,wire,8);
  if(lock)for(const x0 of [x,x+w])d.rect(x0-12,level-22,24,10,hot)
}
const samples=[['銅',.385],['アルミニウム',.90],['鉄',.45]];
function cal(s){
 const C=samples[s.j][1]*s.m,W=Cw*s.w+s.c,E=(C*s.T+W*s.t)/(C+W);
 return {C,W,E}
}
lab('T01','水と金属の温度から、金属の正体を探ろう',[
 c('j','未知の試料','試料A|試料B|試料C'),r('m','金属の質量',30,250,10,100,'g'),r('w','水の質量',50,250,10,120,'g'),r('T','金属の初温',65,100,1,95,'℃'),r('t','水の初温',10,30,1,20,'℃'),r('c','熱量計の熱容量',0,150,5,65,'J/K')
],{
 len:90,pace:9,start:36,trace:true,axes:['熱量計の熱容量','無視した比熱'],
 presets:[['水に入れる',{}],['平衡まで待つ',{},90],['容器を軽くする',{c:5},90]],
 formula:'m c金属 (T金属 − T平衡) = (4.2 m水 + C容器)(T平衡 − T水)',
 note:'水と熱量計の初温は同じです。外部への放熱なし。温度差は時定数12秒の指数関数で減るとし、比熱は理論上の平衡温度から計算します。比較する値は銅0.385、鉄0.45、アルミニウム0.90 J/(g·K) です。',
 quiz:['熱量計が受け取った熱を計算に入れ忘れると、金属の比熱は？','小さく見積もる','大きく見積もる','金属が失った熱量を少なく数えてしまいます。'],
 task:['この金属の比熱を有効数字3桁で求めよう。',2,'平衡温度を読み、熱量計が受け取る熱量も含めて熱収支を立てます。'],
 run(s,t){
   const {C,W,E}=cal(s),M=q=>E+(s.T-E)*exp(-q/12),water=q=>E+(s.t-E)*exp(-q/12),c=C/s.m;
   return {v:[['水の温度',water(t),'℃'],['平衡温度',E,'℃',3],['求めた比熱',c,'J/(g·K)',3],['無視した比熱',c*Cw*s.w/W,'J/(g·K)',3]],
    status:t>65?'平衡時の比熱が最も近いのは'+samples[s.j][0]+'です。熱量計を無視した計算と比べましょう。':'水だけでなく容器も温まります。橙は金属、青は水の温度です。',
    draw(d){
      d.text('水熱量計',215,47);d.rect(49,140,311,275,'#203c51',steel,max(2,s.c/15),9);
      tank(d,62,142,285,260,.45+.38*s.w/250,blue);
      const w=44+3.5*sqrt(s.m);d.rect(130,389-w*.76,w,w*.76,heat(M(t)),wire,2,6);d.text('試料'+['A','B','C'][s.j],130+w/2,389-w*.39,dark,17,'center',w-5);
      thermo(d,273,93,246,water(t));d.text('C = '+s.c+' J/K',194,451,gold,18);
      const q=d.chart(462,93,380,275,0,90,0,100,'時刻 (s)','温度 (℃)',{nx:3});
      if(d.trace)d.dash(463,q.Y(E),841,q.Y(E),green);
      for(const [f,col] of [[M,hot],[water,blue]]){q.plot(f,col,3.7,0,t);q.point(t,f(t),col)}
      d.text('金属',482,432,hot);d.text('水',607,432,blue);d.text('平衡温度',760,432,green)
    }}
 }
});
function latent({m,p}){
 const ts=[0,42,376,796,3056,3096].map(q=>q*m/p);
 const temp=[-20,0,0,100,100,120];
 function at(z){let i=0;while(i<4&&z>=ts[i+1])i++;const f=clamp((z-ts[i])/(ts[i+1]-ts[i]));
   return {i,f,T:mix(temp[i],temp[i+1],f),ice:i===0?1:i===1?1-f:0,steam:i===4?1:i===3?f:0}}
 return {ts,at}
}
lab('T02','熱を加えているのに、なぜ温度が止まる？',[
 r('m','初めの氷の質量',10,100,5,30,'g'),r('p','ヒーターの出力',50,500,10,200,'W')
],{
 len:s=>latent(s).ts.at(-1),start:50,pace:s=>latent(s).ts.at(-1)/18,trace:true,
 presets:[['融解の途中',{},s=>209*s.m/s.p],['水だけ',{},s=>586*s.m/s.p],['沸騰の途中',{},s=>1926*s.m/s.p],['全過程',{}]],
 formula:'供給熱量 Q = Pt　　温度変化 Q = mcΔT　　状態変化 Q = mL',
 note:'1気圧で、融解熱334 J/g、蒸発熱2260 J/g、氷・水・水蒸気の比熱を2.1、4.2、2.0 J/(g·K) とします。放熱はなく、水蒸気も逃がしません。容器内は質量割合の模式図です。',
 quiz:['融解中にヒーター出力だけを2倍にすると？','融け切るまでの時間が半分になる','融点が2倍になる','融解に必要な熱量は同じです。'],
 task:['氷がすべて融けるまでの加熱時間を、−20 ℃から求めよう。',3,'氷を0 ℃まで温める熱と融解熱を足し、出力で割ります。'],
 run(s,t){
   const {ts,at}=latent(s),{i,f,T,ice,steam}=at(t),liquid=1-ice-steam,stop=i===1||i===3;
   return {v:[['温度',T,'℃'],['水の質量',liquid*s.m,'g'],['供給熱量',s.p*t/1000,'kJ'],['融解完了時刻',ts[2],'s']],
    extra:[['氷の質量',ice*s.m,'g'],['水蒸気の質量',steam*s.m,'g']],
    status:['氷の温度が上がります。','融けている間は0 ℃のままです。氷が減り、水が増えます。','すべて水になり、温度が上がります。','沸騰中は100 ℃のまま、水蒸気の割合が増えます。','すべて水蒸気になり、温度が再び上がります。'][i],
    draw(d){
      d.text(['氷を加熱','融解中','水を加熱','沸騰中','水蒸気を加熱'][i],182,45,stop?gold:ink,23);
      d.rect(52,103,266,249,dark,wire);const left=75,bot=333;
      for(let j=0;j<100;j++){
        const a=j%10,b=floor(j/10),z=j/100,x=left+a*24,y=bot-22*b;
        if(z<ice)d.rect(x-8,y-8,16,16,'#c6edff',wire,1,2);
        else if(z<ice+liquid)d.circle(x+4*sin(1.5*t+j),y+4*cos(t+j),7,blue);
        else d.circle(x+7*cos(4*t+j),y+8*sin(3*t+8*j),4,gold)
      }
      d.line(65,370,304,370,hot,5);heatArrows(d,94,407,180,26,hot);
      d.text('氷 '+fmt(100*ice,0)+'%',72,452,wire,17);d.text('水 '+fmt(100*liquid,0)+'%',181,452,blue,17);d.text('蒸気 '+fmt(100*steam,0)+'%',292,452,gold,17);
      const z=d.chart(418,83,433,283,0,ts[5],-20,120,'加熱時間 (s)','温度 (℃)',{ny:7});
      const line=ts.map(q=>[q,at(q).T]);if(d.trace)z.data(line,steel);z.data([...line.filter(a=>a[0]<t),[t,T]],stop?gold:green,4);z.mark(t,T);
      d.text('融解',471,291,blue,18);d.text('沸騰',674,97,gold,18);
      d.text('横ばいの間も供給熱量は増える',641,451,muted,18)
    }}
 }
});
function compress(ratio,dur,relax,t){
  const a=log(ratio)/dur,rate=.4*a-1/relax,q=min(t,dur),excess=300*.4*a*(abs(rate)<1e-8?q:Math.expm1(rate*q)/rate);
  const T=300+excess*exp(-max(0,t-dur)/relax),V=exp(-q*a);return {T,V,P:100*T/300/V}
}
lab('T03','同じ体積まで押しても、圧力が違うのは？',[
 r('r','圧縮比',1.2,3,.1,2),r('d','押す時間',.2,20,.2,1,'s'),r('k','放熱の時定数',1,12,.5,4,'s')
],{
 len:s=>s.d+4*s.k,start:1,pace:s=>(s.d+4*s.k)/16,trace:true,
 presets:[['一気に押す',{d:.4},.4],['ゆっくり押す',{d:18},18],['押して待つ',{d:1}]],
 formula:'dT/dt = −(γ−1)T (dV/dt)/V − (T − T外)/τ　　pV/T = 一定',
 note:'初めは100 kPa、300 K、1 L。二原子分子の理想気体で γ = 1.4 です。押している間は体積を指数関数で小さくし、周囲との熱の移動は温度差に比例するとします。',
 quiz:['圧縮直後にピストンを固定して待つと圧力は？','周囲に熱を渡して下がる','さらに上がる','体積一定でも気体が冷えると圧力は下がります。'],
 task:['十分待って初めの温度に戻った後の圧力を求めよう。',3,'同じ温度なら圧力は体積に反比例するため、初めの圧力に圧縮比を掛けます。'],
 run(s,t){
   const f=q=>compress(s.r,s.d,s.k,q),{T,V,P}=f(t),end=s.d+4*s.k;
   return {v:[['体積',V,'L',3],['温度',T,'K',1],['圧力',P,'kPa',2],['放熱後の圧力',100*s.r,'kPa']],
    status:t<s.d?'圧縮中です。短い時間で押すほど、熱が逃げる前に温度が高くなります。':'体積を保っています。周囲へ熱が逃げ、温度と圧力が下がります。',
    draw(d){
      piston(d,62,104,248,292,V,T,t);d.text('周囲 300 K',182,442,muted);
      heatArrows(d,92,371-292*V,182,-clamp((T-300)*.24,0,47),hot);
      if(d.trace)d.dash(46,396-292/s.r,335,396-292/s.r,blue);
      for(let i=0;i<2;i++){
        const col=i?blue:hot,z=d.chart(420,64+209*i,425,133,0,end,i?80:280,i?max(240,f(s.d).P*1.12):max(360,f(s.d).T*1.06),i?'時刻 (s)':'',i?'圧力 (kPa)':'温度 (K)',{ny:2,col});
        const p=q=>i?f(q).P:f(q).T;
        if(d.trace)d.dash(z.X(s.d),z.y,z.X(s.d),z.y+z.h,wire);
        z.plot(p,col,3,0,t);z.mark(t,p(t))
      }
    }}
 }
});
lab('T04','落ちるおもりのエネルギーはどこへ移る？',[
 r('m','おもりの合計質量',1,10,.5,5,'kg'),r('h','落下距離',.5,2,.1,1.5,'m'),r('n','落下回数',1,20,1,8,'回'),r('w','水の質量',50,250,10,150,'g'),r('C','容器の熱容量',0,120,10,40,'J/K')
],{
 len:s=>s.n,pace:1,start:3.5,trace:true,axes:['した仕事','温度上昇'],
 presets:[['1回落とす',{n:1}],['10回落とす',{n:10}],['設定回数の後',{},s=>s.n]],
 formula:'仕事 W = Nmgh　　温度上昇 ΔT = W/(4.2m水 + C容器)',
 note:'断熱されていて、失った位置エネルギーはすべて水と容器を温めます。水の比熱は4.2 J/(g·K) です。一定速度で1回1秒かけて降ろす模式図で、巻き戻すときは羽根から切り離します。',
 quiz:['落下回数を2倍にし、水と容器はそのままにすると？','温度上昇が2倍','温度上昇は同じ','外へ熱が逃げないので、加えた仕事に比例して温度が上がります。'],
 task:['設定した回数を終えたときの温度上昇を求めよう。',3,'総仕事を水と容器を合わせた熱容量で割ります。'],
 run({m,h,n,w,C},t){
   const Q=m*g*h*t,cap=Cw*w+C,H=Q/cap,Y=110+(t>=n?1:t%1)*95*h;
   return {v:[['した仕事',Q,'J'],['温度上昇',H,'K',4],['水温',20+H,'℃',4],['最終の温度上昇',m*g*h*n/cap,'K',4]],
    status:'おもりの落下 '+min(n,floor(t))+' 回が完了しました。羽根車が仕事をし、水と容器の内部エネルギーが増えます。',
    draw(d){
      d.line(92,86,274,86,wire,3);d.circle(92,86,21,steel,wire);d.line(71,86,71,Y,wire,2);
      d.rect(37,Y,68,55,gold);d.text(m+' kg',71,Y+28,dark,16);
      tank(d,151,164,252,228,.72,blue);d.line(273,80,273,352,wire,6);
      d.rect(243,61,60,46,steel,wire);d.line(273+25*cos(6*t),63,273+25*cos(6*t),104,gold,4);
      for(let i=0;i<4;i++){const a=6*t+i*PI/2;d.line(273,318,273+90*cos(a),318+19*sin(a),i%2?green:gold,11)}
      if(d.trace)for(let i=0;i<12;i++)d.circle(273+103*cos(3*t+i*2.2),312+42*sin(3*t+i*2.2)+i%3*6,4,blue);
      d.text('断熱容器',275,434,muted);d.text('落下 '+floor(t)+' / '+n+' 回',680,49,green,21);
      const z=d.chart(508,122,329,247,0,m*g*h*n,0,m*g*h*n/cap,'仕事 (J)','温度上昇 (K)');
      z.plot(x=>x/cap,hot,4,0,Q);z.mark(Q,H)
    }}
 }
});
lab('T05','同じ質量なら、平衡温度は中間になる？',[
 c('a','高温の物体','銅|アルミ|鉄',1),c('b','低温の物体','銅|アルミ|鉄'),r('m','それぞれの質量',50,300,10,100,'g'),r('T','高温側の初温',60,100,1,80,'℃'),r('t','低温側の初温',5,45,1,20,'℃')
],{
 len:120,pace:10,start:14,trace:true,
 presets:[['同じ材質',{a:0,b:0}],['高温側がアルミ',{a:1,b:0}],['低温側がアルミ',{a:0,b:1}],['平衡付近',{},120]],
 formula:'平衡温度 = (C₁T₁ + C₂T₂)/(C₁+C₂)　　熱流率 = 3.0 (T₁ − T₂) W',
 note:'2物体を外界から断熱します。比熱は銅0.385、アルミニウム0.90、鉄0.45 J/(g·K)。各物体内で温度は均一とし、接触面の熱コンダクタンスを3.0 W/Kとします。',
 quiz:['同じ質量で熱いアルミと冷たい銅を接触させると、平衡温度は？','初めの高温側に近い','初めの低温側に近い','比熱が大きいアルミの方が、同じ熱量での温度変化が小さいためです。'],
 task:['外部へ熱が逃げないときの平衡温度を求めよう。銅0.385、アルミ0.90、鉄0.45 J/(g·K)。',3,'それぞれの熱容量を重みとした平均を取ります。'],
 run(s,t){
   const A=s.m*samples[s.a][1],B=s.m*samples[s.b][1],E=(A*s.T+B*s.t)/(A+B),f=q=>exp(-3*(1/A+1/B)*q),a=q=>E+(s.T-E)*f(q),b=q=>E+(s.t-E)*f(q);
   return {v:[['高温側',a(t),'℃'],['低温側',b(t),'℃'],['熱流率',3*(a(t)-b(t)),'W'],['平衡温度',E,'℃']],
    status:abs(a(t)-b(t))<.05?'ほぼ熱平衡です。温度差がなくなると、正味の熱の移動が止まります。':'温度差が小さくなると、接触面を通る正味の熱の移動も小さくなります。',
    draw(d){
      for(const [x,j,temp,C,col] of [[41,s.a,a(t),A,hot],[214,s.b,b(t),B,blue]]){
        d.text('熱容量',x+86,79,col,18);d.text(fmt(C)+' J/K',x+86,111,col,22);
        d.rect(x,154,171,163,heat(temp),wire,2,6);d.text(samples[j][0],x+85,214,dark,19);
        d.text(fmt(temp,1)+' ℃',x+85,261,dark,23);
      }
      for(let i=0;i<3;i++)d.arrow(214-f(t)*142,364+26*i,214+f(t)*142,364+26*i,hot,3);
      const z=d.chart(464,90,374,286,0,120,0,100,'時刻 (s)','温度 (℃)');
      if(d.trace)d.dash(464,z.Y(E),838,z.Y(E),green);
      for(const [fn,col] of [[a,hot],[b,blue]]){z.plot(fn,col,3,0,t);z.point(t,fn(t),col)}
    }}
 }
});

lab('T06','同じ温度の金属と木で、触れた感じが違うのは？',[
 r('t','板の初めの温度',5,42,1,20,'℃'),r('s','皮膚の初めの温度',28,36,1,33,'℃'),r('k','接触の強さ',.2,1,.1,.8)
],{
 len:12,pace:1,start:2,trace:true,
 presets:[['冷たい板',{t:15}],['皮膚と同温',{t:33,s:33}],['温かい板',{t:40}]],
 formula:'T皮膚 = T板 + (T初 − T板) exp(−kt/τ)　　τ金属 = 2.5 s、τ木 = 22 s',
 note:'触れた部分の皮膚だけに注目した比較モデルです。大きな板の温度は一定とし、熱の伝わり方の違いを代表的な時定数で表します。実際の皮膚温や感覚の予測値ではありません。',
 quiz:['皮膚より温かい同温の板に触れたとき、皮膚温が速く上がるのは？','金属','木','熱が伝わりやすいと、流れが逆向きでも変化が速くなります。'],
 task:['接触前の皮膚と板の温度差を、皮膚から板を引く順で求めよう。',3,'板が温かければ温度差は負になります。'],
 run(s,t){
   const skin=(i,q)=>s.t+(s.s-s.t)*exp(-s.k*q/(i?22:2.5)),D=s.s-s.t;
   return {v:[['金属側の皮膚',skin(0,t),'℃'],['木側の皮膚',skin(1,t),'℃'],['両側の差',abs(skin(0,t)-skin(1,t)),'K'],['初めの温度差',D,'K']],
    status:D===0?'最初から同温なら熱の移動はなく、どちらも変化しません。':'板の初温は同じです。金属側の皮膚は、木よりも速く'+(D>0?'冷えます。':'温まります。'),
    draw(d){
      const z=d.chart(501,92,344,288,0,12,0,45,'接触時間 (s)','皮膚温 (℃)',{ny:3,nx:3});
      if(d.trace)d.dash(502,z.Y(s.t),845,z.Y(s.t),wire);
      for(let i=0;i<2;i++){
        const x=118+i*203,col=i?gold:blue,T=skin(i,t),f=q=>skin(i,q);
        d.rect(x-86,261,172,97,i?'#a06e3c':d.grad(x-90,261,x+120,318,[steel,wire,steel]),col,2,6);
        if(i)for(let j=0;j<7;j++)d.path(seq(40,k=>[x-78+4*k,275+j*11+3*sin(k*.35+j)]),'#754427',1.8);
        d.rect(x-36,87,72,174,'#f3b998',ink,2,32);d.rect(x-21,102,42,47,'#ffdbc5',null,0,14);d.rect(x-26,207,52,48,heat(T),null,0,18);
        d.text(fmt(T,1)+' ℃',x,53,col,20);d.text(i?'木':'金属',x,394,col,21);
        for(const sgn of [-1,1])d.arrow(x+sgn*56,261,x+sgn*56,261+clamp((T-s.t)*(i?1.2:5),-60,60),hot,4);
        z.plot(f,col,4,0,t);z.point(t,T,col)
      }
      d.text('板はどちらも '+s.t+' ℃',218,448,muted,18)
    }}
 }
});
lab('T07','水を上から温めても、全体に熱が届く？',[
 c('where','熱源','下から|上から'),r('p','ヒーターの出力',20,160,10,100,'W'),r('w','水の質量',150,400,25,250,'g')
],{
 len:130,pace:9,start:80,trace:true,vec:true,
 presets:[['下を加熱',{where:0}],['上を加熱',{where:1}],['同じ時刻・下',{where:0},90],['同じ時刻・上',{where:1},90]],
 formula:'全体で mcΔT平均 = Pt　　層間の熱流率 = G(T高 − T低)',
 note:'20 ℃の水を上下2層に等分し、熱容量は各層 mc/2 とします。対流が起きやすい下側加熱では G = 34 W/K、上側では G = 0.9 W/K とした比較モデルです。流線は循環の模式図で、流体方程式の解ではありません。',
 quiz:['同じ熱量を加えたとき、上下の温度差が残りやすいのは？','上から加熱','下から加熱','温かく密度の小さい水が上にあると層が安定します。'],
 task:['水全体の平均温度を求めよう。初温20 ℃、比熱4.2 J/(g·K)。',2,'熱が外に逃げないので、平均温度の上昇は Pt / (mc) です。'],
 run({where,p,w},t){
   const G=where?.9:34,C=w*Cw,D=q=>p/(2*G)*(1-exp(-4*G*q/C)),avg=q=>20+p*q/C;
   const top=q=>avg(q)+(where?1:-1)*D(q)/2,bot=q=>avg(q)-(where?1:-1)*D(q)/2;
   return {v:[['上層',top(t),'℃'],['下層',bot(t),'℃'],['平均温度',avg(t),'℃'],['上下の温度差',D(t),'K']],
    status:where?'上層だけが温まりやすく、上下に温度の違う層が残ります。':'温まった水が浮き上がり、冷たい水が下がる循環で上下の温度差が小さくなります。',
    draw(d){
      const color=x=>'hsl('+clamp(205-4.6*(x-20),8,210)+' 66% 41%)';
      d.rect(54,99,330,288,d.grad(54,99,54,387,[color(top(t)),color(bot(t))]),wire,3);
      const y=where?90:395;d.line(105,y,331,y,hot,10);d.text('ヒーター',219,where?55:430,hot);
      if(d.trace)d.dash(55,243,382,243,wire);
      for(let i=0;i<30;i++){
        const a=t*.13+i*tau/30;
        const x=where?78+(i%6)*55:219+120*cos(a),y=where?128+52*floor(i/6)+5*sin(a):243+102*sin(a);
        d.circle(x,y,4.5,ink);
        if(i%6===0&&!where)d.vec(x,y,x-30*sin(a),y+27*cos(a),ink,3)
      }
      d.text('上層',453,41,gold,20);d.text('下層',586,41,blue,20);
      const z=d.chart(484,113,354,266,0,130,20,max(top(130),bot(130))+3,'時刻 (s)','温度 (℃)');
      for(const [fn,c] of [[top,gold],[bot,blue]]){z.plot(fn,c,3.5,0,t);z.mark(t,fn(t),c)}
    }}
 }
});
const sigma=5.670374419e-8;
function cooling(T,S,e){
 const a=[T],dt=2,p=q=>e*sigma*.02*(q**4-S**4);
 for(let i=0;i<900;i++){const x=a[i];a.push(x-dt*p(x-.5*dt*p(x)/100)/100)}
 return q=>{const k=min(899,floor(q/dt));return mix(a[k],a[k+1],q/dt-k)}
}
lab('T08','真空中で、同じ温度の表面は同じ速さで冷える？',[
 r('e','表面Aの放射率',.05,1,.05,.9),r('b','表面Bの放射率',.05,1,.05,.15),r('T','物体の初温',330,600,10,450,'K'),r('S','周囲の温度',240,320,10,290,'K')
],{
 len:1800,pace:115,start:300,vec:true,trace:true,axes:['時刻','Aの温度'],
 presets:[['放射率をそろえる',{e:.6,b:.6}],['黒い面と光沢面',{e:.95,b:.05}],['初めの瞬間',{},0]],
 formula:'P正味 = εσS(T⁴ − T周囲⁴)　　C dT/dt = −P正味',
 note:'真空中で面積0.020 m²、熱容量100 J/Kの灰色体を比較します。σ ≈ 5.67×10⁻⁸ W/(m²·K⁴)。周囲からの吸収も含め、温度を2秒刻みの中点法で積分します。色の明暗は放射率を表す模式図です。',
 quiz:['物体と周囲の温度が等しくなると、正味の放射は？','ゼロ','放射率に比例した正の値','放射と吸収がつり合います。'],
 task:['初めの瞬間の表面Aの正味の放射電力を求めよう。面積0.020 m²。',3,'放射率と σS に、物体と周囲の絶対温度の4乗の差を掛けます。'],
 run({T,S,e,b},t){
   const A=cooling(T,S,e),B=cooling(T,S,b),power=x=>e*sigma*.02*(x**4-S**4);
   return {v:[['Aの温度',A(t),'K'],['Bの温度',B(t),'K'],['Aの正味放射',power(A(t)),'W',3],['Aの初めの放射',power(T),'W',3]],
    status:'放射率が大きいほど、同じ温度での正味放射が大きくなります。周囲の温度に近づくと冷却は遅くなります。',
    draw(d){
      const z=d.chart(493,86,346,295,0,1800,S,T,'時刻 (s)','温度 (K)',{nx:3});
      for(const [y,f,eps,l,col] of [[137,A,e,'A',hot],[348,B,b,'B',blue]]){
        const h=round(210-185*eps),P=eps*sigma*.02*(f(t)**4-S**4),L=clamp(42*sqrt(P/42),1,60);
        d.circle(135,y,54,'rgb('+h+','+h+','+h+')',col,2);
        d.text(l,135,y,h>130?dark:ink,26);
        for(let i=0;i<12;i++){const a=i*PI/6;d.vec(135+58*cos(a),y+58*sin(a),135+(58+L)*cos(a),y+(58+L)*sin(a),col,2.6)}
        d.text('ε = '+fmt(eps),340,y-22,col);d.text(fmt(P,2)+' W',340,y+22);
        if(d.trace)d.fade(.36,()=>z.plot(f,col));z.plot(f,col,3.4,0,t);z.point(t,f(t),col)
      }
    }}
 }
});
lab('T09','気体の測定値をどんな軸で描くと直線になる？',[
 c('mode','一定に保つ量','温度|圧力|体積'),r('T','温度',220,480,10,300,'K'),r('V','体積',1,4,.1,2,'L'),r('P','圧力',80,180,5,125,'kPa'),c('axis','等温グラフの横軸','体積|体積の逆数',1)
],{
 trace:true,axes:['体積の逆数','気体の圧力'],
 disable(s,k){return (k==='P'&&s.mode!==1)||(k==='V'&&s.mode===1)||(k==='axis'&&s.mode!==0)},
 presets:[['等温・体積を半分',{mode:0,V:1,T:300}],['定圧・温度を上げる',{mode:1,T:420}],['定積で加熱',{mode:2,T:420}]],
 formula:'pV = nRT　　n = 0.100 mol　　R = 8.314 J/(mol·K)　　1 kPa·L = 1 J',
 note:'温度は絶対温度です。等温では温度、定圧では外圧、定積では体積を設定値として保ち、残りの条件を変えます。実験ノートでは横軸を「体積の逆数」「絶対温度」に切り替えられます。',
 quiz:['一定温度で、圧力と比例関係にある量は？','体積の逆数','体積','pV が一定なので p は 1/V に比例します。'],
 task:['この理想気体の圧力と体積の積を求めよう。物質量0.100 mol。',3,'pV は nRT です。単位は kPa·L と J が同じになります。'],
 run(s){
   const T=s.T,V=s.mode===1?.1*R*T/s.P:s.V,P=.1*R*T/V,a=s.mode===0,b=s.mode===1;
   return {v:[['気体の体積',V,'L',3],['気体の圧力',P,'kPa',2],['絶対温度',T,'K'],['圧力×体積',P*V,'J']],
    extra:[['体積の逆数',1/V,'L⁻¹',5]],
    status:a?s.axis?'圧力と体積の逆数は比例します。':'体積を2倍にすると圧力は半分になります。':b?'外圧一定で、体積は絶対温度に比例します。':'体積一定で、圧力は絶対温度に比例します。',
    draw(d){
      d.rect(39,165,337,235,'#19415c',blue);piston(d,86,100,242,275,V/5,T,0,s.mode===2);
      d.text('恒温槽 '+T+' K',211,438,blue);d.text(b?'外圧 '+P+' kPa':s.mode===2?'ピストン固定':'可動ピストン',201,30);
      const z=d.chart(475,95,368,279,0,a?s.axis?1:4.2:500,0,b?5:a?.1*R*T*1.1:.1*R*500/V,a?s.axis?'体積の逆数 (L⁻¹)':'体積 (L)':'絶対温度 (K)',b?'体積 (L)':'圧力 (kPa)');
      const fn=x=>a?s.axis?.1*R*T*x:.1*R*T/max(x,.01):b?.1*R*x/P:.1*R*x/V;
      if(d.trace)z.plot(fn,blue);z.mark(a?s.axis?1/V:V:T,b?V:P)
    }}
 }
});
// Unfold elastic reflections in a box. Count crossings of x = (2j+1)L, including the right edge.
function gas(n,T,L,seed=5){
 const rand=random(seed),m=4.65e-26,kB=1.380649e-23;
 const particles=seq(n,()=>[rand()*2,rand()*2,.3+1.4*rand(),.3+1.4*rand()]);
 const k=sqrt(n*kB*T/(m*particles.reduce((a,p)=>a+p[2]*p[2],0)));
 const fold=q=>1-abs(q%2-1);
 const simulate=t=>{
   let J=0,count=0;
   const dots=particles.map(([x,y,u,v])=>{
     const vx=u*k,X=x+vx*t/L,N=floor((X+1)/2)-floor((x+1)/2);
     J+=2*m*vx*N;count+=N;
     return [fold(X),fold(y+v*k*t/L),X%2<1?1:-1]
   });
   return {dots,J,count,P:t?J/(t*1e-9*(L*1e-9)**2)/1000:0}
 };
 return {simulate,P:n*kB*T/(L*1e-9)**3/1000}
}
lab('T10','壁をたたく一粒ずつの衝突が、どう圧力になる？',[
 r('n','分子数',4,120,4,28,'個'),r('L','立方体の一辺',24,80,4,40,'nm'),r('T','温度',100,600,25,300,'K'),r('D','観測時間',.1,2,.1,.6,'ns'),action('分子の初期配置を変える',(s,u)=>{u.newRun();u.at(0,true)})
],{
 len:s=>s.D,start:.16,pace:.045,timeUnit:'ns',precision:4,vec:true,trace:true,axes:['時刻','平均圧力'],
 presets:[['少数・短時間',{n:8,D:.1}],['多数・長時間',{n:100,D:1.5}],['測定終了',{},s=>s.D]],
 formula:'1回の力積 = 2m|vₓ|　　p平均 = Σ(2m|vₓ|)/(S Δt)　　長時間の平均 p = NkBT/V',
 note:'一辺 L の立方体を正面から投影します。質量4.65×10⁻²⁶ kgの粒子が壁と弾性衝突し、分子間衝突は無視します。x方向の平均二乗速度を kBT/m にそろえた標本です。測定開始時は圧力を未測定とします。',
 quiz:['同じ箱・同じ温度で分子数を2倍にすると、長時間平均の圧力は？','2倍','変わらない','一定時間に壁へ渡す運動量が平均で2倍になります。'],
 task:['十分に長い時間の平均圧力を求めよう。kB = 1.381×10⁻²³ J/K。',3,'体積を m³ に換算し、NkBT/V を計算します。Pa から kPa への換算にも注意します。'],
 run({n,L,T,D},t,u){
   const h=gas(n,T,L,u.run*31),{P,J,count,dots}=h.simulate(t);
   return {v:[['右壁への衝突',count,'回'],['累積力積',J*1e21,'×10⁻²¹ N·s',4],['平均圧力',t>0?P:'未測定','kPa',4],['長時間の平均',h.P,'kPa',4]],
    status:'橙の壁に当たった回数を数えます。測定時間を長くすると、衝突の偏りの影響が小さくなります。',
    draw(d){
      const w=210+1.7*L,X=226-w/2,Y=237-w/2;
      d.rect(X,Y,w,w,dark,wire,3);d.line(X+w,Y,X+w,Y+w,hot,6);
      dots.forEach(([x,y,b],i)=>{
        const px=X+7+(w-14)*x,py=Y+7+(w-14)*y;
        if(i<6)d.vec(px,py,px+b*17,py,muted,2,7);d.circle(px,py,4.5,x>.92?hot:blue)
      });
      d.text('右壁',X+w,41,hot);d.text('一辺 '+L+' nm',218,449,muted);
      const z=d.chart(514,100,327,263,0,D,0,max(h.P*2,P*1.15),'観測時間 (ns)','平均圧力 (kPa)');
      if(d.trace)d.dash(514,z.Y(h.P),842,z.Y(h.P),gold);
      z.plot(x=>h.simulate(x).P,green,2.5,0,t,96);if(t>0)z.mark(t,P);d.text('黄の破線は長時間の平均',677,444,gold,17)
    }}
 }
});

lab('T11','同じ熱を与えても、温度の上がり方が違う？',[
 r('n','気体の物質量',.5,2,.1,1,'mol'),r('Q','それぞれの供給熱量',200,2400,100,1500,'J'),c('gas','気体','単原子分子|二原子分子')
],{
 len:12,start:8,pace:1.5,vec:true,trace:true,
 presets:[['加熱開始',{}],['加熱後',{},12],['二原子分子',{gas:1},12]],
 formula:'Cᵥ = fR/2　　Cₚ = Cᵥ + R　　ΔT = Q/(nC)　　定圧の仕事 W = nRΔT',
 note:'初めはどちらも300 K。自由度 f は単原子分子で3、二原子分子で5です。12秒かけて熱量を等しい速さで供給します。圧力一定の可動ふたは準静的に動きます。',
 quiz:['同じ熱量で温度上昇が大きいのは？','定積','定圧','定積では体積変化に伴う仕事がゼロです。'],
 task:['ここまでに定圧の気体がした仕事を求めよう。',2,'ここまでの供給熱量に R/Cₚ を掛けます。終了時の熱量に t/12 を掛けてください。'],
 run({n,Q,gas},t){
   const cv=(gas?2.5:1.5)*R,q=Q*t/12,a=q/(n*cv),b=q/(n*(cv+R)),W=n*R*b;
   return {v:[['定積の温度上昇',a,'K'],['定圧の温度上昇',b,'K'],['定圧の仕事',W,'J'],['供給済みの熱量',q,'J']],
    status:'定積では熱がすべて内部エネルギーに移ります。定圧では一部がピストンを押す仕事になります。',
    draw(d){
      for(let i=0;i<2;i++){
        const x=53+i*434,T=300+(i?b:a),h=.55*(i?T/300:1),w=i?W:0;
        d.text(i?'定圧・可動':'定積・固定',x+161,36,i?gold:blue,23);
        piston(d,x+42,110,234,201,h,T,t*.35,!i,round(40*n));
        if(d.trace)d.dash(x+12,201,x+310,201,muted);
        if(d.vectors&&i)d.arrow(x+301,201,x+301,311-201*h,gold);
        heatArrows(d,x+85,351,139,26);
        d.rect(x+9,379,301,20,grid);d.rect(x+9,379,301*(q-w)/Q,20,blue);
        if(w>0)d.rect(x+9+301*(q-w)/Q,379,301*w/Q,20,gold);
        d.text('内部 '+fmt(q-w,1)+' J',x+91,437,blue,18);d.text('仕事 '+fmt(w,1)+' J',x+254,437,gold,18)
      }
      d.line(435,39,435,453,grid)
    }}
 }
});
lab('T12','どちらも断熱なのに、温度が下がるのは？',[
 r('r','最終体積の倍率',1.1,3,.1,2),r('T','初めの温度',280,450,10,330,'K'),c('gas','気体','単原子分子|二原子分子')
],{
 len:6,pace:.8,start:4.5,vec:true,trace:true,
 presets:[['仕切りを外す',{}],['膨張完了',{},6],['大きく膨張',{r:3},6]],
 formula:'ΔU = −W　　自由膨張 W = 0　　準静的な断熱膨張 TV^(γ−1) = 一定',
 note:'1 molの理想気体を断熱した2つの装置で比較します。左は真空への自由膨張で、膨張途中の温度は平衡温度として定義しません。右は可逆断熱膨張です。時刻は両過程の進み具合を比べるための表示です。',
 quiz:['真空中への断熱自由膨張後、理想気体の温度は？','変わらない','下がる','外圧がゼロで仕事をせず、熱の出入りもないためです。'],
 task:['準静的な断熱膨張を終えた後の温度を求めよう。',3,'体積の倍率を r とし、T₀/r^(γ−1) を計算します。γ は単原子で5/3、二原子で7/5です。'],
 run({r,T,gas},t){
   const k=gas?.4:2/3,u=t/6,ratio=1+(r-1)*u,T2=T/ratio**k,W=R*(T-T2)/k;
   return {v:[['自由膨張の終温',T,'K'],['ピストン側の温度',T2,'K'],['外へした仕事',W,'J'],['ピストン側の終温',T/r**k,'K']],
    status:'左では気体が真空に広がるだけです。右ではピストンを動かす仕事をするため、内部エネルギーが減ります。',
    draw(d){
      d.text('真空へ自由膨張',219,47,blue,23);d.text('ピストンを押す断熱膨張',667,47,gold,23);
      d.rect(52,148,330,214,dark,wire,3);const X=52+330/r;
      if(t===0)d.line(X,148,X,362,gold,5);else if(d.trace)d.dash(X,148,X,362,muted);
      const rand=random(12);
      for(let i=0;i<64;i++){
        const q=rand()/r,y=rand(),a=rand()*tau,l=q+t*(.19+rand()*.14)*cos(a),b=y+t*.31*sin(a);
        d.circle(58+318*(1-abs((l+6)%2-1)),155+200*(1-abs((b+6)%2-1)),4,blue)
      }
      piston(d,527,123,263,239,ratio/r,T2,t*.46);if(d.trace)d.dash(508,362-239/r,830,362-239/r);
      d.vec(821,362-239/r,821,362-239*ratio/r,gold,4);
      d.text('仕事  0 J',222,411,blue,21);d.text('仕事  '+fmt(W,1)+' J',661,411,gold,21);
      d.text('熱の出入りなし',449,453,green,19)
    }}
 }
});
lab('T13','終点が同じでも、気体のした仕事は同じ？',[
 r('v','終点の体積',1.2,4,.1,3,'L'),r('p','終点の圧力',120,300,10,240,'kPa'),c('path','注目する順序','定積 → 定圧|定圧 → 定積')
],{
 trace:true,hint:'終点 B をドラッグ',
 presets:[['上の経路',{path:0}],['下の経路',{path:1}],['体積差を小さく',{v:1.4}]],
 formula:'W = ∫p dV　　ΔU = 3(p₂V₂ − p₁V₁)/2　　Q = ΔU + W',
 note:'始点Aは1 L、100 kPa。単原子分子理想気体を考えます。膨張時に気体が外へした仕事と吸収した熱量を正に取ります。1 kPa·L = 1 J です。',
 quiz:['先に定積加熱してから膨張させる経路で、より大きい量は？','外にした仕事','内部エネルギーの変化','高い圧力で膨張するため面積が大きくなります。内部エネルギーは状態だけで決まります。'],
 task:['選んだ経路の吸収熱量を求めよう。始点は100 kPa、1 L。',3,'単原子分子の内部エネルギー変化に、定圧区間の圧力と体積変化の積を足します。'],
 run({p,v,path}){
   const W1=p*(v-1),W2=100*(v-1),U=1.5*(p*v-100);
   return {v:[['上の仕事',W1,'J'],['下の仕事',W2,'J'],['内部エネルギーの変化',U,'J'],['注目経路の吸熱量',U+(path?W2:W1),'J']],
    status:'2経路の仕事の差は '+fmt(W1-W2)+' J。内部エネルギーの変化が同じなので、吸収する熱量も同じだけ違います。',
    draw(d,u){
      const z=d.chart(81,66,447,337,0,4,0,320,'体積 (L)','圧力 (kPa)',{ny:4});
      z.area(()=>100,1,v,blue+'55');z.area(()=>p,1,v,gold+'54',100);
      z.data([[1,100],[1,p],[v,p]],gold,path?2:5);z.data([[1,100],[v,100],[v,p]],blue,path?5:2);
      for(const [y,col] of [[100,blue],[p,gold]])d.arrow(z.X(1),z.Y(y),z.X((v+1)/2),z.Y(y),col);
      if(d.trace){d.dash(z.X(v),z.Y(p),z.X(v),403);d.dash(81,z.Y(p),z.X(v),z.Y(p))}
      z.point(1,100,wire);d.text('A',z.X(1)-17,z.Y(100)+19);d.text('B',z.X(v)+20,z.Y(p)-13);
      d.handle(z.X(v),z.Y(p),(x,y)=>u.set({p:(403-y)*320/337,v:(x-81)*4/447}));
      d.text('状態変化で増える内部エネルギー',711,72,muted,17);
      d.text(fmt(U)+' J',716,114,green,25);
      for(const [i,W,col] of [[0,W1,gold],[1,W2,blue]]){
        const y=203+120*i;d.text((i?'下':'上')+'の吸熱量 '+fmt(U+W)+' J',715,y,col,19);
        const x=594,w=247*U/(U+W1);d.rect(x,y+21,w,24,green);d.rect(x+w,y+21,247*W/(U+W1),24,col)
      }
      d.text('緑は ΔU、右側は仕事',715,429,muted,17);
    }}
 }
});
lab('T14','熱機関を逆に回すと、熱はどちらへ移る？',[
 c('rev','回す向き','熱機関|冷凍機'),r('H','高温熱源',400,750,10,600,'K'),r('L','低温熱源',220,350,10,300,'K'),r('Q','高温側の熱量',300,1200,50,800,'J')
],{
 len:8,start:2.7,pace:1,continuous:true,trace:true,
 presets:[['熱機関',{rev:0}],['逆サイクル',{rev:1}],['温度差を縮める',{H:400,L:340}]],
 formula:'Q低/Q高 = T低/T高　　W = Q高 − Q低　　η = W/Q高　　冷凍機の成績係数 = Q低/W',
 note:'可逆なカルノーサイクル1周の収支です。右は温度とエントロピーの図で、長方形の面積が正味仕事の大きさを表します。経過時間はサイクルを見やすくするための模式的な時間です。',
 quiz:['逆サイクルで低温側から熱をくみ上げるには？','外から仕事を与える','外へ仕事を取り出す','低温側の熱と外からの仕事が、高温側へ渡す熱になります。'],
 task:['1周で出入りする仕事の大きさを求めよう。',1,'低温側の熱量 Q低 = Q高 T低/T高 として熱量の差を取ります。'],
 run({H,L,Q,rev},t){
   const C=Q*L/H,W=Q-C,S=Q/H;
   return {v:[['低温側の熱量',C,'J'],['仕事の大きさ',W,'J'],['正回転の効率',100*W/Q,'%'],['逆回転の成績係数',C/W,'']],
    status:rev?'外からの仕事と低温側からの吸熱を合わせて、高温側に熱を渡します。':'高温側から受けた熱の一部を仕事に変え、残りを低温側に渡します。',
    draw(d){
      d.rect(65,38,289,63,'#6f342f',hot);d.text('高温熱源 '+H+' K',210,70);
      d.rect(65,382,289,63,'#154977',blue);d.text('低温熱源 '+L+' K',210,413);
      d.circle(210,241,63,dark,green,3);d.text(rev?'冷凍機':'熱機関',210,241,green,23);
      for(const [p,q,col,b] of [[[210,110],[210,175],hot,Q],[[210,306],[210,375],blue,C],[[279,241],[441,241],gold,W]]){
        const A=rev?q:p,B=rev?p:q,f=(t*.6)%1;
        d.arrow(...A,...B,col,4+12*b/Q,20);d.circle(mix(A[0],B[0],f),mix(A[1],B[1],f),5,ink)
      }
      d.text(fmt(Q)+' J',130,142,hot);d.text(fmt(C)+' J',130,339,blue);d.text('仕事 '+fmt(W)+' J',371,200,gold,18);
      const z=d.chart(525,97,310,283,0,S*1.15,0,800,'エントロピー変化 (J/K)','温度 (K)');
      const path=[[0,H],[S,H],[S,L],[0,L],[0,H]];if(rev)path.reverse();
      if(d.trace)z.area(()=>H,0,S,green+'40',L);z.data(path,green,3);
      const phase=t>8?t%8:t,k=min(3,floor(phase/2)),f=phase/2-k,A=path[k],B=path[k+1];
      d.arrow(z.X(A[0]),z.Y(A[1]),z.X(B[0]),z.Y(B[1]),gold,4);
      z.point(mix(A[0],B[0],f),mix(A[1],B[1],f),gold,8);d.text('面積 ＝ 仕事の大きさ',694,454,green,17)
    }}
 }
});
// Pressure in kPa from NIST Chemistry WebBook SRD 69, H2O, Bridgeman & Aldrich fits.
// Smooth the small gaps between tabulated ranges. Match 100 °C at standard pressure.
function psat(t){
 const q=t+K;
 const P=(a,b,c,T=q)=>100*10**(a-b/(T-c));
 const param=[[5.40221,1838.675,31.737],[5.20389,1733.926,39.485],[5.0768,1659.793,45.854],[5.08354,1663.125,45.622]];
 if(q>373)return mix(P(...param[3],373),101.325,(q-373)/.15);
 for(let i=0;i<3;i++){
   const a=[303,333,359][i];if(q<=a)return P(...param[i]);
   if(q<a+1)return mix(P(...param[i],a),P(...param[i+1],a+1),q-a)
 }
 return P(...param[3])
}
lab('T15','温度を変えずに水を沸騰させられる？',[
 r('P','外圧',10,101.325,.025,70,'kPa'),r('T','水温',10,100,.5,90,'℃')
],{
 trace:true,hint:'グラフを押して水温と外圧を変える',
 presets:[['標準気圧',{P:101.325,T:85}],['水温を保ち減圧',{P:50,T:85}],['沸騰の境目',{P:101.325,T:100}]],
 formula:'沸騰の目安　p飽和(T) ≧ p外　　境界では p飽和(T沸点) = p外',
 note:'水面上の圧力を変えた瞬間を比較します。水深による圧力差、過熱、気化による冷却は無視します。水の飽和蒸気圧には NIST の Antoine 式の係数を使い、区間の隙間は補間しています。',
 quiz:['水面の圧力を下げたとき、水の沸点は？','低くなる','高くなる','より低い温度で飽和蒸気圧が外圧に届きます。'],
 task:['この温度での飽和蒸気圧から外圧を引いた差を、グラフを使って求めよう。',2,'飽和蒸気圧曲線の高さから、水平な外圧線の高さを引きます。'],
 run({P,T}){
   const B=solve(x=>psat(x)-P,0,100),p=psat(T),boil=p+1e-8>=P;
   return {v:[['沸点',B,'℃'],['飽和蒸気圧',p,'kPa',3],['蒸気圧と外圧の差',p-P,'kPa',3],['状態',boil?'沸騰条件':'未到達','']],
    status:boil?'飽和蒸気圧が外圧以上です。水中で蒸気の泡が成長できます。':'蒸気の泡が外圧に押しつぶされます。水温を保ったまま外圧を下げてみましょう。',
    draw(d,u){
      tank(d,51,122,276,277,.73);heatArrows(d,79,107,223,-P*.75,gold);d.text('外圧 '+fmt(P,3)+' kPa',190,58,gold);
      if(boil)for(let i=0;i<32;i++)d.circle(81+((i*83)%219),220+((i*43)%157),3+i%8,null,wire,1.6);
      d.text(boil?'沸騰の条件を満たす':'まだ沸騰しない',189,444,boil?gold:blue);
      const z=d.chart(433,84,393,292,0,100,0,110,'水温 (℃)','圧力 (kPa)',{ny:5});
      z.plot(psat,blue,4);d.line(433,z.Y(P),826,z.Y(P),gold,2.8);z.point(B,P,gold,7);z.mark(T,p,green);
      if(d.trace)d.dash(z.X(B),z.Y(P),z.X(B),376,wire);
      d.zone(433,84,393,292,(x,y)=>u.set({T:100*(x-433)/393,P:110*(376-y)/292}));
      d.text('交点の温度が沸点',636,450,gold,18)
    }}
 }
});

const saturated=T=>psat(T)*1e6/(461.5*(T+K));
lab('T16','透明な水蒸気が水滴に変わるのは何℃？',[
 r('T','初めの気温',18,38,.5,28,'℃'),r('m','初めの相対湿度',35,100,1,65,'%'),r('rate','冷却速度',.5,2,.1,1,'K/min')
],{
 len:s=>s.T/s.rate,timeUnit:'分',pace:2.4,start:14,trace:true,
 presets:[['冷やし始める',{}],['露点で止める',{},s=>(s.T-dew(s))/s.rate],['0 ℃まで冷却',{},s=>s.T/s.rate]],
 formula:'相対湿度 = 水蒸気密度 / 飽和水蒸気密度 × 100　　飽和水蒸気密度 = p飽和/(RᵥT)',
 note:'1 m³の密閉容器を一定体積のまま冷却します。水蒸気を理想気体とし、Rᵥ = 461.5 J/(kg·K) です。霜は扱いません。一般の定圧冷却による露点とは条件が異なります。',
 quiz:['露点より低くなると、水蒸気と水滴を合わせた水の量は？','変わらない','増える','外から水は加わらず、気体の一部が液体に変わります。'],
 task:['初めの飽和水蒸気密度と相対湿度から、容器の水の総質量を求めよう。',3,'1 m³ 当たりの飽和量に初めの相対湿度を小数に直して掛けます。'],
 run(s,t){
   const T=max(0,s.T-t*s.rate),A=saturated(s.T)*s.m/100,B=saturated(T),m=min(A,B),D=dew(s);
   return {v:[['気温',T,'℃'],['露点',D,'℃'],['水滴になった量',max(0,A-B),'g'],['水の総質量',A,'g']],
    extra:[['相対湿度',100*m/B,'%'],['飽和水蒸気密度',B,'g/m³'],['水蒸気密度',m,'g/m³'],['初めの飽和水蒸気密度',saturated(s.T),'g/m³']],
    status:T>D+.005?'水蒸気量は一定のまま、相対湿度が '+fmt(100*m/B,1)+' % に上がりました。':T>D-.005?'飽和に達しました。この温度が露点です。':'湿度は100 %のままです。飽和量を超えた水が水滴に変わります。',
    draw(d){
      d.rect(40,98,309,257,dark,wire);d.text('密閉容器 1 m³',194,46);
      const rand=random(47),N=round(3*A);
      for(let i=0;i<N;i++){
        let a=rand(),b=rand();
        if(i<round(3*m))d.circle(56+268*a+6*sin(t+i),119+191*b+5*cos(t+i),3.7,muted);
        else d.ball(55+275*a,341-b*20,6,blue)
      }
      d.text('水蒸気 '+fmt(m)+' g',194,397,muted,19);d.text('結露 '+fmt(A-m)+' g',194,436,blue,19);
      const z=d.chart(459,82,370,289,0,40,0,55,'気温 (℃)','水蒸気密度 (g/m³)');
      z.plot(saturated,blue);d.dash(459,z.Y(A),830,z.Y(A),gold);
      if(d.trace)d.dash(z.X(D),z.Y(A),z.X(D),371,green);
      z.point(D,A,green,7);z.mark(T,m,gold);d.text('飽和曲線',519,447,blue,18);d.text('露点',679,447,green,18)
    }}
 }
});
function dew(s){return solve(q=>saturated(q)-saturated(s.T)*s.m/100,0,s.T)}
function wet(T,rh,k){
 const M=psat(T)*rh/100,C=16,L=2400,h=.24;
 const evap=q=>max(0,(psat(q)-M)*.002*k);
 const balance=q=>h*(T-q)-L*evap(q),W=solve(balance,0,T);
 const pts=[[T,0]];
 for(let i=0;i<250;i++){
   const [temp,m]=pts.at(-1),v=temp+.2*balance(temp)/C;
   pts.push([temp+.4*balance(v)/C,m+.4*evap(v)])
 }
 const at=q=>{const a=min(floor(q/.4),249);return pts[a].map((x,i)=>mix(x,pts[a+1][i],q/.4-a))};
 return {W,at,evap}
}
lab('T17','ぬれた温度計の方が低く示すのはなぜ？',[
 r('rh','相対湿度',15,100,1,45,'%'),r('T','気温',15,40,.5,28,'℃'),r('k','蒸発のしやすさ',.5,1.5,.1,1)
],{
 len:100,start:53,pace:7,trace:true,axes:['相対湿度','乾湿の差'],
 presets:[['乾いた空気',{rh:20},75],['湿った空気',{rh:85},75],['飽和',{rh:100},75]],
 formula:'C dT湿/dt = h(T乾 − T湿) − L dm蒸発/dt　　Q蒸発 = L Δm',
 note:'蒸発速度は水面と周囲の水蒸気圧差に比例する簡略モデルです。気化熱2400 J/g、温度計の熱容量16 J/K、周囲からの熱の伝わりやすさ0.24 W/Kとしています。湿度表の実測値には使いません。',
 quiz:['相対湿度100 %で、同じ温度から始めると乾湿の差は？','ゼロ','最大になる','正味の蒸発がないため、気化による冷却が起こりません。'],
 task:['ここまでに蒸発で失った熱量を求めよう。気化熱2400 J/g。',3,'実験ノートで蒸発量を確認し、気化熱を掛けます。'],
 run({rh,T,k},t){
   const f=wet(T,rh,k),[W,m]=f.at(t);
   return {v:[['乾いた温度計',T,'℃'],['ぬれた温度計',W,'℃'],['乾湿の差',T-W,'K'],['気化に使った熱',2400*m,'J']],
    extra:[['蒸発量',m,'g',5],['平衡温度',f.W,'℃']],
    status:rh===100?'飽和した空気では、2本の温度計は同じ温度です。':'気化熱を奪われて温度が下がります。周囲から伝わる熱と釣り合うと、それ以上は下がりません。',
    draw(d){
      thermo(d,95,113,242,T,0,44,hot);thermo(d,281,113,242,W,0,44,blue);
      d.rect(262,353,38,31,'#b9edff77',wire);d.line(281,384,281,403,wire,5);tank(d,229,384,103,50,.6);
      d.text('乾球',104,43,hot);d.text('湿球',284,43,blue);
      const n=min(18,round(2300*f.evap(W)));
      for(let i=0;i<n;i++)d.circle(224+14*sin(i+t),364-(t*3+i*37)%173,3,cyan);
      const z=d.chart(471,91,370,282,0,100,0,45,'時刻 (s)','温度 (℃)',{ny:3});
      z.plot(()=>T,hot,4,0,t);z.plot(x=>f.at(x)[0],blue,3.7,0,t);z.mark(t,W);
      if(d.trace)d.dash(471,z.Y(f.W),841,z.Y(f.W),green);
      d.text('緑の破線は湿球の平衡温度',653,452,green,18)
    }}
 }
});
function spread(n,t,seed){
 const rand=random(901+seed),fold=x=>1-abs(x%2-1);
 return seq(n,()=>{const a=rand()*tau,v=.28+.5*rand();return [fold(30+rand()*.49+t*v*cos(a)),fold(30+rand()+t*v*sin(a))]})
}
lab('T18','仕切りを外した後、すべて左に戻ることはある？',[
 c('n','分子数','4個|12個|40個|100個',1),action('初期配置を変えて再実験',(s,u)=>{u.newRun();u.at(0,true)})
],{
 len:24,pace:1.7,start:3,trace:true,axes:['時刻','左側の分子数'],
 presets:[['4個を放す',{n:0}],['100個を放す',{n:3}],['仕切りを戻す',{},0]],
 formula:'P(左が k 個) = ₙCₖ / 2ⁿ　　P(全て左) = 1/2ⁿ',
 note:'仕切りを外した時刻を0とし、壁と弾性衝突する独立な粒子を動かします。右の棒は平衡時に左右が等確率とした理論分布です。実際の粒子の時刻ごとの数は丸印で示します。',
 quiz:['粒子数を大きくしたとき、平衡状態で左側の割合は？','半分付近に集中する','0から1まで同じ確率になる','左右がほぼ半分の分け方が、端に偏る分け方より多いためです。'],
 task:['平衡時に全分子が左にいる確率を求めよう。指数表記も使えます。',2,'1個ごとに左にいる確率が1/2なので、そのN乗を求めます。'],
 run(s,t,u){
   const n=[4,12,40,100][s.n],p=spread(n,t,u.run),left=p.filter(a=>a[0]<.5).length,P=[2**(-n)];
   for(let i=1;i<=n;i++)P.push(P.at(-1)*(n+1-i)/i);
   return {v:[['左側の分子数',left,'個'],['右側の分子数',n-left,'個'],['全て左の理論確率',P[0],'',6],['左の割合',100*left/n,'%']],
    status:'全て左に戻る確率はゼロではありません。分子を増やすと、半分付近の割合に集中します。',
    draw(d){
      d.rect(38,112,383,243,dark,wire);if(t>0)d.dash(229,113,229,355,muted);else d.line(229,111,229,355,gold,6);
      p.forEach(([x,y])=>d.ball(48+363*x,124+219*y,n<25?8:4,x<.5?blue:hot));
      d.text('左 '+left+' 個',130,69,blue);d.text('右 '+(n-left)+' 個',321,69,hot);
      d.text(t?'仕切りなし':'仕切りあり',221,409,wire,18);
      const z=d.chart(510,93,331,273,0,n,0,112*P[n/2],'左側の分子数','平衡時の確率 (%)');
      P.forEach((v,i)=>{const Y=z.Y(v*100),w=min(29,250/n);d.rect(z.X(i)-w/2,Y,w,366-Y,i===left?gold:blue,null,0,1)});
      if(d.trace)d.dash(z.X(n/2),93,z.X(n/2),366,wire);z.mark(left,100*P[left],gold);
      d.text('黄は現在の個数',649,452,gold,17)
    }}
 }
});
lab('T19','放熱を無視すると、熱容量はどう見積もられる？',[
 r('P','ヒーターの電力',20,120,5,60,'W'),r('C','本来の熱容量',200,600,20,400,'J/K'),r('k','放熱のしやすさ',0,6,.25,2,'W/K'),r('D','加熱時間',60,200,10,100,'s')
],{
 len:s=>s.D+140,start:166,pace:16,trace:true,axes:['時刻','温度'],
 presets:[['断熱',{k:0}],['放熱あり',{k:3}],['加熱を止めた瞬間',{},s=>s.D]],
 formula:'C dT/dt = P − k(T − T外)　　C補正 = (PΔt − ∫ k(T − T外)dt)/ΔT',
 note:'外気温20 ℃。加熱を止めた後の温度差は時定数 C/k で指数減衰します。放熱係数 k を既知として加熱中の放熱を積分し、加熱直後の温度上昇を使います。物体は相変化しないものとします。',
 quiz:['加えた熱がすべて物体を温めたと仮定すると、熱容量は？','大きく見積もる','小さく見積もる','同じ供給熱量に対して観測される温度上昇が小さいためです。'],
 task:['放熱を無視して求める見かけの熱容量を求めよう。',2,'電力と加熱時間の積を、加熱停止時の温度と20 ℃の差で割ります。'],
 run({P,C,k,D},t){
   const rise=z=>k>0?P/k*(1-exp(-k*min(z,D)/C))*exp(-max(0,z-D)*k/C):P*min(z,D)/C,T=q=>20+rise(q),loss=P*D-C*rise(D);
   return {v:[['温度',T(t),'℃'],['加熱中の放熱量',loss,'J'],['見かけの熱容量',P*D/rise(D),'J/K'],['補正した熱容量',(P*D-loss)/rise(D),'J/K']],
    extra:[['停止時の温度',T(D),'℃']],
    status:t<D?'加熱中にも周囲へ熱が逃げます。点線は同じ熱容量で放熱がない場合です。':'加熱を止めました。加熱中に逃げた熱量を引くと、本来の熱容量に戻ります。',
    draw(d){
      const z=d.chart(86,85,496,293,0,D+140,15,25+P*D/C,'時刻 (s)','温度 (℃)');
      if(d.trace){d.dashed(()=>z.plot(x=>20+P*min(D,x)/C,muted,2));z.clip(()=>d.poly([...seq(80,i=>[z.X(i*D/79),z.Y(T(i*D/79))]),[z.X(D),z.Y(20+P*D/C)]],hot+'3d',null))}
      d.dash(z.X(D),85,z.X(D),378,gold);d.text('加熱停止',z.X(D),52,gold,18);
      z.plot(T,hot,4,0,min(t,D));if(t>D)z.plot(T,blue,4,D,t);z.mark(t,T(t));
      d.text('投入した熱量の内訳',738,91,ink,19);d.rect(641,146,188,224,blue);
      d.rect(641,146,188,224*loss/(P*D),hot);d.text('放熱 '+fmt(100*loss/(P*D),1)+' %',734,121,hot,18);
      d.text('温度上昇に使用',735,399,blue,17);d.text('冷却中は青い線',280,451,blue,18)
    }}
 }
});
function engine({a,H,L}){
  const at=q=>{const V=1.15-.35*cos(q),f=.5+.44*cos(q-a*rad),T=1/(f/H+(1-f)/L),p=.048*R*T/V;return {V,p,f,T}};
  let W=0;const path=seq(241,i=>at(tau*i/240));
  for(let i=1;i<path.length;i++)W+=(path[i].p+path[i-1].p)*.5*(path[i].V-path[i-1].V);
  return {at,path,W}
}
lab('T20','高温側へ気体を送るタイミングで、仕事はどう変わる？',[
 r('a','体積変化との位相差',-180,180,5,90,'°'),r('H','高温部',400,800,20,600,'K'),r('L','低温部',240,360,10,300,'K')
],{
 len:6,continuous:true,start:1.44,trace:true,vec:true,axes:['体積変化との位相差','1周の仕事'],
 presets:[['膨張中に加熱',{a:90}],['位相差ゼロ',{a:0}],['タイミングを逆に',{a:-90}]],
 formula:'p = nR/(V高/T高 + V低/T低)　　1周の仕事 W = ∮p dV',
 note:'高温側と低温側の圧力が共通な理想気体0.048 molについての簡略モデルです。左がディスプレーサー、右が仕事を取り出すピストンです。体積と高温側体積比を別々の正弦波で指定し、1周の仕事を240区間で積分します。実機の熱損失や始動は扱いません。',
 quiz:['同じ体積で膨張中の圧力が圧縮中より大きいと、正味の仕事は？','正','負','膨張時に外へする仕事が、圧縮時に受ける仕事を上回ります。'],
 task:['現在の圧力と体積の積を求めよう。p–V 図から読み取ってよい。',3,'縦軸の圧力と横軸の体積を掛けます。1 kPa·L は 1 J です。'],
 run(s,t){
   const {at,path,W}=engine(s),a=t*tau/6,{f,T,V,p}=at(a),h=332-166*f,Y=362-145*V;
   return {v:[['体積',V,'L',3],['圧力',p,'kPa'],['1周の仕事',W,'J'],['圧力×体積',p*V,'J']],
    status:abs(W)<.01?'膨張と圧縮が同じ経路を往復し、仕事は相殺します。':W>0?'時計回りのループです。気体が1周で外に仕事をします。':'反時計回りのループです。駆動には外からの仕事が必要です。',
    draw(d){
      d.rect(64,151,128,217,d.grad(0,151,0,368,['#19496d','#883e2b']),wire);
      d.rect(68,h,120,29,steel,muted);d.line(130,h,130,101,wire,4);
      d.rect(259,Y,128,368-Y,'#224966');d.path([[258,138],[258,368],[387,368],[387,138]],wire,3);
      d.rect(260,Y,124,20,gold);d.line(322,Y,322,75,wire,7);
      d.line(194,351,256,351,hot,13);d.line(194,355,256,355,hot,4);
      d.circle(227,80,46,null,steel,4);d.line(227,80,227+42*cos(a),80+42*sin(a),gold,4);
      d.line(227+42*cos(a),80+42*sin(a),322,76,wire,4);d.line(227+31*cos(a-s.a*rad),80+31*sin(a-s.a*rad),130,101,green,4);
      d.text('低温部',126,127,blue,16);d.text('高温部',127,400,hot,17);d.text('動力ピストン',327,400,gold,16);
      d.vec(416,268,416,268-80*sin(a),gold,4);
      const z=d.chart(513,85,333,290,.7,1.6,0,420,'体積 (L)','圧力 (kPa)');
      const data=path.map(x=>[x.V,x.p]);if(d.trace)z.data(data,steel,2,green+'25');
      z.data(data.slice(0,1+floor(240*(t>6?t%6:t)/6)),green,4);z.point(V,p,gold,8);
      const B=at(a+.15);d.arrow(z.X(V),z.Y(p),z.X(B.V),z.Y(B.p),gold,3,12);
      d.text('一周の面積と回転方向に注目',688,452,muted,18)
    }}
 }
});

})();
