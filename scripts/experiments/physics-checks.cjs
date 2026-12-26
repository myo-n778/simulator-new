// Analytic checks for the school models. No renderer, URL or external packages required.
// Compare conserved quantities and limiting situations, including sign conventions and units.
'use strict';
const {at,init,Experiments,Lab}=require('./models.cjs');
const assert=require('node:assert/strict');
const {abs,sin,cos,tan,atan,asin,atan2,PI,sqrt,exp,log,pow,hypot,max}=Math;
const tau=2*PI,deg=PI/180,g=9.8;
const checked=new Set(),fails=[];let count=0;
function expect(id,actual,reference,rel=1e-7,absolute=1e-9){
  count++;checked.add(id);
  const ok=typeof reference==='number'?Number.isFinite(actual)&&abs(actual-reference)<=absolute+rel*abs(reference):actual===reference;
  if(!ok)fails.push({id,actual,reference})
}
const data=(id,p={},t)=>{
  for(const [key,value] of Object.entries(p)){
    const spec=Lab.defs[id].controls.find(c=>c.key===key);
    if(!spec||(spec.type==='range'?value<spec.lo||value>spec.hi:value<0||value>=spec.options.length)){
      fails.push({id,key,value,reason:'outside UI'})
    }
  }
  const m=at(id,p,t);return m.v.concat(m.extra||[]).map(a=>a[1])
};
const test=(id,ref,p={},t,tol)=>{const row=data(id,p,t);for(const [index,value] of Object.entries(ref))expect(id,row[index],value,tol)};
const eq=(id,p,t,f,reference=0,tol)=>expect(id,f(...data(id,p,t)),reference,tol);
function mechanics(){
  test('M01',[1.5,-1,1,-1],{},3);
  const flight=sqrt(6/g);
  test('M02',[0,6*flight,flight,g*flight],{},flight);
  test('M02',{2:flight},{v:2});
  test('M03',{2:565},{},1);test('M03',{2:490},{},3);test('M03',{2:0},{kind:2},.2);
  // 20 cm water column, 100 cm² section. Buoyancy is unchanged by depth when fully submerged.
  for(const h of [28,38])test('M04',{2:19.6,3:9.8},{h});
  test('M04',{2:9.8,3:19.6},{h:10});
  for(const b of [6,12,18])test('M05',{3:-4},{b},init('M05',{b}).u.duration);
  test('M06',[4,4,2,2],{a:30,b:30});eq('M06',{a:20,b:60},0,(l,r)=>l*cos(20*deg)-r*.5);
  eq('M07',{},.1,(f,h)=>f+h);eq('M07',{},.1,(f,h,a,b)=>a+3*b);
  test('M08',[5,5,9.8,0],{},1);test('M08',{1:.3*2*g},{},2.2);
  test('M09',[19.35,.0735,1.47,.5*20*.0735**2]);
  test('M10',[1.47,1.47,.85*1.47,1.47/8],{},.5);
  const T=sqrt(2*.825/g)-sqrt(2*.775/g);
  test('M11',{0:1000*T,1:.05/T,3:(.05/T)**2/1.6});
  test('M12',[atan(4/9)/deg,sqrt(97)/14,sqrt(10/g),g/8],{},.5);
  for(const a of [0,90,180])test('M13',{2:30*cos(a*deg)},{a});
  test('M14',[0,30,sqrt(30),-4],{f0:4,f1:0,f2:-4,x:6});
  test('M15',{0:10.29,1:2,2:2,3:0},{F:6});eq('M15',{},.68,(_,a,b)=>a+2*b,15);
  eq('M16',{},3,(_,v,w,P)=>v+2*w-P);test('M16',{0:2.4,3:2.4},{},3);
  const period=tau*sqrt(.8/g);
  test('M17',{1:period*(1+(10*deg)**2/16+11*(10*deg)**4/3072)}, {},0,2e-7);
  test('M18',{0:2/1.5,1:4*sin(.32/1.5),3:4/1.5});
  test('M19',{0:7,1:49+9.8,2:0,3:7},{v:7},0);
  eq('M19',{rod:1},.37,(v,_,y)=>v*v+2*g*y,6.5**2,.0001);
  test('M20',[1.2,.6,.6,.3],{},2);
  eq('M21',{},.44,(_,x,y)=>2*x+y);test('M21',{0:4.9,1:0},{fix:1});
  test('M22',{0:1/.64,1:1,3:100/(.64*.64*2*g)});
  test('M23',{1:2,2:2*.75**2,3:.75**2});
  for(const f of [0,50,100])test('M24',{0:200-2*f,2:2,3:0},{f,type:0});
  for(const t of [0,2,26.9,39])eq('M25',{L:.65},t,(a,b,c)=>a+b+c,100);
  const roll=8/(7*.25*g);
  test('M26',[20/7,20/(7*.12),0,roll],{},roll+.1);
  test('M27',{0:0,1:0,2:0},{r:4,a:60,p:0});test('M27',{0:8},{r:4,a:60,p:1});
  const L=.001*tau*22;
  test('M28',[L,.098*sin(37*deg),.098/L,tau*L/.098]);
  const mu=398600,r=7000,R=15500;
  const transfer=sqrt(2*mu*R/(r*(R+r)));
  test('M29',{0:sqrt(mu/r),1:transfer-sqrt(mu/r),3:sqrt(mu/r)},{},10);
  test('M29',{0:sqrt(mu/R)}, {},22000);
  test('M30',[-27,0,55*.27,100*4.9/55],{},0);
  test('M30',{2:0},{fixed:0},.45);
}
function thermal(){
  const c=100*.385,C=4.2*120+65;
  test('T01',{0:20,1:(c*95+C*20)/(c+C),2:.385},{},0);
  test('T01',{2:.9,3:.9},{j:1,c:0});
  test('T02',[0,15,6.27,56.4],{},31.35);
  test('T02',{0:100,1:15}, {},(42+334+420+1130)*30/200);
  for(const t of [0,.32,1,3.4,16])eq('T03',{},t,(V,T,p)=>p*V/T,1/3);
  test('T04',{0:588,1:588/670,2:20+588/670},{},8);
  eq('T05',{},17,(A,B)=>90*A+38.5*B,90*80+38.5*20);
  test('T05',{2:180,3:50},{a:0,b:0},0);
  test('T06',{0:20+13/Math.E,1:20+13*exp(-2.5/22)},{},2.5/.8);
  for(const where of [0,1])eq('T07',{where},80,(a,b)=>((a+b)/2-20)*250*4.2,8000);
  test('T08',{0:450,1:450,2:5.670374419e-8*.02*.9*(450**4-290**4)}, {},0);
  eq('T08',{b:.9},800,(A,B)=>A-B);
  for(const mode of [0,1,2])eq('T09',{mode},0,(V,p,T)=>p*V/T,.8314);
  test('T10',{3:28*1.380649e-23*300/(40e-9)**3/1000}, {},.3);
  eq('T10',{},.16,(_,imp,p)=>imp*1e-21/(40e-9)**2/(.16e-9)/1000-p);
  test('T11',[1000/8.314,600/8.314,600,1500],{},12);
  const final=330/2**(2/3);
  test('T12',[330,final,1.5*8.314*(330-final),final],{},6);
  test('T13',[480,200,930,1410]);test('T13',{3:1130},{path:1});
  for(const rev of [0,1])test('T14',[400,400,50,1],{rev});
  test('T15',{0:100,1:101.325},{P:101.325,T:100},0,.003);
  test('T16',{0:28,2:0},{},0);test('T16',{1:28},{m:100},0,.001);
  test('T17',[28,28,0,0],{rh:100},78);
  test('T18',{0:12,1:0,2:2**-12,3:100},{},0);
  eq('T18',{},11,(a,b)=>a+b,12);
  test('T19',{0:20+30*(1-exp(-.5))*exp(-.33),1:6000-12000*(1-exp(-.5)),3:400}, {},166);
  test('T20',{2:0},{a:0});expect('T20',data('T20',{a:-90})[2],-data('T20',{a:90})[2]);
}
function waves(){
  test('W01',[0,-.7*tau,3,1],{},0);
  test('W01',{1:.7*tau},{dir:1},0);
  test('W02',[0,0,0,4],{},4);test('W02',{0:1.6},{sg:0},4);
  test('W03',[sqrt(.02*g),50*sqrt(.02*g),50*sqrt(.005*g),1.25]);
  // One opening only. Inner radius in cm. Length difference independent of end correction.
  for(const corr of [0,1]){
    const end=1.525*corr;
    test('W04',{1:85-end,2:255-end,3:340/(4*(.85+.01525*corr)),4:170,5:340},{L:85,c:340,r:2.5,corr,f:100},.001);
  }
  test('W05',[20,0,12],{screen:20});
  test('W06',{0:0,1:1/(1+tau*.16/3),2:3},{},0);
  test('W07',{0:3,2:2/3,3:1000*4.9/(74*2/3)**2});
  test('W08',[1000/220,440,660,880]);
  test('W09',{2:2000/340,3:340});
  test('W10',[34,0,68,34]);test('W10',{1:1},{x:34});
  for(const p of [0,1])test('W11',[sqrt(5),sqrt(5),0,1-p],{x:0,p});
  test('W12',{1:78,2:162,3:84});
  const a=asin(sqrt(.5)/1.33);
  test('W13',{0:a/deg,1:50*tan(a),2:50/1.33});
  test('W14',[-60/7,2/7,-12,'正立虚像']);
  test('W15',{0:1000/60,2:1000/17-60});
  test('W16',[6,5,14.25,570]);
  test('W17',{2:asin(.1638)/deg,3:546});test('W17',{3:273},{read:1});
  test('W18',{0:asin(sin(14*deg)/1.5)/deg,2:asin(1.46/1.5)/deg,3:asin(sqrt(1.5**2-1.46**2))/deg});
  for(const p of [0,1])test('W19',[480/17,15/17,p?50:100],{p});
  test('W20',[3,500,2,30000/340],{},3+30/340);
  expect('W20',data('W20',{},3)[1]>500&&data('W20',{},4)[1]<500,true);
  test('W21',[.4,136,68,68]);test('W21',{2:136},{path:1});
  test('W22',[32,0,3,'平行光'],{L:32});
  test('W23',[50,25,12.5,12.5]);test('W23',{2:0},{p:0});
  eq('W24',{},0,(i,n,B)=>4*asin(.86/n)/deg-2*i-B);
  expect('W24',data('W24',{k:1})[3]>49&&data('W24',{k:1})[3]<54,true);
  test('W25',[900,0,1.5,300]);test('W25',{1:1},{x:300});
  test('W26',[sqrt(4.125),4.125,.825,1.5]);
  test('W27',[12.5*hypot(2/1.2,1/.9),0,0,1],{x:.5,z:.5});
  test('W28',[544,asin(1/1.6)/deg,748]);
}
function electric(){
  for(const p of [0,1]){
    test('E01',{0:3,1:0},{p,x:7.5,y:5},0,.0005);
    eq('E01',{p,x:4.5},0,(v,d,E,dv)=>v+dv,6);
  }
  for(const t of [0,1,8,24,64]){
    // Battery work is the sum of electrostatic energy and resistor heat.
    eq('E02',{p:1},t,(a,b,q,H,I,E)=>H+E-6*q,0);
    test('E02',{0:6*(1-exp(-t/8)),1:0,4:3*exp(-t/8)},{p:1},t)
  }
  test('E02',{0:6,1:0,2:24,3:0,6:2},{p:3},0);
  for(const t of [0,1,20,40])eq('E02',{p:3},t,(a,b,q,H)=>2*a*a+4*b*b+H,72);
  test('E03',[100,.2,20,0],{p:0,U:2});test('E03',{0:0,1:0},{p:2,U:-1});
  // Independently difference the computed flux. Millivolts and milliwebers.
  for(const t of [1.2,2.8,4.4]){
    const h=.0001;
    test('E04',{1:(data('E04',{},t-h)[3]-data('E04',{},t+h)[3])/(2*h)}, {},t,1e-6)
  }
  expect('E04',data('E04',{p:1},1.7)[1],-data('E04',{p:0},1.7)[1]);
  expect('E05',data('E05',{p:1,b:1},1)[0],data('E05',{p:0,b:0},1)[0]);
  test('E05',{0:0,2:0},{I:0},4);
  eq('E06',{},0,(a,b,c)=>a+b-c);
  eq('E06',{},0,(a,b,c)=>4*a+6*c,6);eq('E06',{},0,(a,b,c)=>4*b+6*c,-3);
  test('E07',[8,-4,-4,0],{m:3});
  test('E08',[-7,7,0,'分離'],{order:0},6);test('E08',[0,0,0,'分離'],{order:1},6);
  const eps=8.8541878e-12;
  test('E09',[0,0,0],{kind:0,x:5});test('E09',{0:.375,2:.375e-9/eps},{kind:1,x:5});
  for(const kind of [0,1])test('E09',{1:-3*8.9875517923/.2**2},{kind,x:20,q:-3});
  test('E10',[-3,3,0,0],{loc:1});test('E10',[-3,0,0,-3],{loc:1,earth:1});
  test('E11',{0:0,3:2*2*8.9875517923*.8/hypot(.8,.25)**3});
  for(const p of [0,1])test('E12',[1500,4.8,(p?-1:1)*1.75882001e11*1500*(4e-9)**2*50,(p?-1:1)*1.75882001e11*1500*4e-15],{p},4);
  test('E13',[40,6,240,720]);test('E13',[40,3,120,180],{p:1});
  for(const x of [10,40,80])test('E14',[eps*1e12*.01/.007,6/.007,6*(1-x/100),7],{x});
  test('E15',[PI*.04,1.1/(PI*.04),1/(PI*.04),1.1]);
  test('E16',[1.5,3,.5,1]);test('E16',{0:13.5,1:6.75},{p:1});
  test('E17',{2:50*500/550},{p:0});test('E17',{2:51},{p:1});
  test('E18',[.5,2.5,.5,1]);test('E18',{0:0,1:3},{p:1});
  test('E19',[0,0,15,40],{x:60});
  test('E20',{0:1,1:0},{x:40});test('E20',{0:1.45,1:0},{x:58,p:1});
  test('E21',[20,hypot(30,20),atan(2/3)/deg]);
  test('E22',[2,50,50/g,100+50/g]);test('E22',{1:0,2:0},{a:0});
  test('E23',{2:0},{B:0},1);expect('E23',data('E23',{},1.12)[2]>0,true);
  test('E24',[6,-36,-18,18],{},.5);test('E24',[12,0,0,18],{},1);
  test('E24',[6,36,18,18],{},1.5);
  test('E25',[2,80,-80,80],{},1);test('E25',{2:0},{},2.2);
  const period=tau*sqrt(.04*10e-6)*1000;
  test('E26',[60,0,180,period],{},0);
  test('E26',{0:0,1:sqrt(360e-6/.04)*1000,2:0,4:180}, {},period/4);
  for(const t of [1.17,3,5.4])eq('E26',{},t,(q,i)=>q*q/20+.04*i*i/2,180);
  test('E27',[5,90,20,5]);
  test('E28',[30,1800,58.2,97]);test('E28',{1:450},{U:4});
  test('E29',[-3.2,8e28*1.602176634e-19*1e-6*.0032,-6.4]);
  test('E30',[0,0,0],{dir:1});
  test('E31',{0:10,1:0,2:10},{p:1,C:0},5,.001);
  expect('E31',data('E31',{C:90})[2]<data('E31',{C:10})[2],true);
  for(const dir of [0,1])test('E32',[1,(dir?-1:1)/.299792458,149.896229,2/.299792458],{dir},.5/.299792458);
  test('E33',{0:1/(tau*sqrt(240e-6*105.5e-12))/1000});
  for(const B of [-.6,.6])test('E34',[B*(1-1/Math.E),200*B/Math.E,36/Math.E,36],{B},.2);
}
function atoms(){
  const e=1.602176634e-19,h=6.62607015e-34,c=299792458,em=1.75882001e11,hc=h*c/e*1e9;
  test('A01',{0:3,1:sqrt(400*em)*1e-6,2:400/(.0016*.03)**2/1e11});
  for(const [p,[r,n]] of [[.82,2],[1.02,3],[1.15,5],[.91,4],[1.24,6],[.75,1]].entries()){
    const w=(900-1.2)*4*PI*(r*1e-6)**3/3*g,U=Math.round(w*.004/(n*e)*10)/10;
    test('A02',{2:r,3:n*e*1e19},{p,U},1,.001)
  }
  eq('A02',{U:0},0,(fall,v)=>fall+v);
  test('A03',{1:h*1e15/e-2.2,3:h*1e15/e});test('A03',{0:0},{U:3});
  eq('A04',{p:0},2,(length,range)=>2*length-range);
  test('A05',{1:16},{},3);eq('A05',{},4,(N,_,__,decay)=>N+decay,32);
  test('A06',{0:sqrt(2*1000*em)*1e-7,1:0},{p:0});
  test('A07',{2:-12},{f:8},5);test('A07',{2:0,3:0},{f:12},9);
  test('A08',{1:hc/630,2:c/(630e-9)*1e-14});
  test('A09',{0:hc/30,1:154.06,2:139.22},{},0,.0001);
  const theta=atan(12.5/135)/2,lambda=h/sqrt(2*(e/em)*4000*e)*1e12;
  test('A10',[lambda,theta/deg,lambda/(2*sin(theta))]);
  test('A11',[1800,500,250000,2.4]);
  eq('A12',{},5,(inCount,q,back,pct)=>back/inCount*100-pct);
  test('A13',[486.13,486.13,hc/486.13],{p:0,q:0,w:486.13});
  for(const [p,[Z,N,dZ,dN]] of [[84,126,-2,-2],[6,8,1,-1],[6,5,-1,1],[28,32,0,0]].entries()){
    test('A14',[Z,N,Z+N+dZ+dN,dZ,dN],{p})
  }
  eq('A15',{},18,(n,m,r)=>(n-m)/18-r);eq('A15',{},18,(n,m,r,std)=>sqrt(n+m)/18-std);
  const rho=.6/(.299792458*1.6);
  test('A16',{1:1000*(rho-sqrt(rho*rho-.35**2)),2:0});
  for(const p of [0,1])for(let j=0;j<2;j++)expect('A16',data('A16',{p,h:0})[j],-data('A16',{p,h:1})[j]);
  test('A16',[0,0,0,0],{p:2});
  test('A17',[2.897771955e6/5700,5.670374419e-14*5700**4,(5700/3500)**4],{},0,.0001);
  test('A18',{0:2,1:.5,3:4.9});
  test('A19',[-3.4,3.4,3.4-13.6/25,hc/(3.4-13.6/25)]);
  test('A20',{0:11460,3:2});test('A20',{0:5730,3:1},{f:50});
  eq('A21',{},9,(n,m,v)=>n+m+v,1000);
  test('A21',{0:500,1:500*log(2)},{a:4,b:4},4);
  test('A22',[1022,511,0,c*1e-7],{},1.2,.00001);
}

mechanics();thermal();waves();electric();atoms();
if(fails.length)console.error(fails);
assert.equal(fails.length,0,'Physics regression');
assert.deepEqual([...checked].sort(),Array.from(Experiments,x=>x.id).sort(),'Missing experiment');
console.log('Physics checks',count,'passed for',checked.size,'experiments');
