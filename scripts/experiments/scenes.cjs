// Offline still-life studio. Every code gets a separate staged apparatus.
// Geometry is shared with scripts/preview-scenes.cjs, never shipped in the app.
module.exports = function createExperimentScene(code,T,{
  group,eye,space,mat,glass,shine,mesh,box,ball,rod,curve,tube,ring,arrow,dash,rotate,coil,platform,
  trolley,tracks,section,rail,wave,atom,pulse,wire,pulley,bob,cell,resistor,plates,inductor,
  blue,orange,gold,red,teal,cyan,purple,copper,iron,ink,silver,chalk,rubber
}){

  const {PI,sin,cos,exp,sqrt,abs}=Math,tau=PI*2,sides=[-1,1],aqua="#46c6e4",wood="#b47748";
  const repeat=(n,f)=>{for(let i=0;i<n;i++)f(i)};
  const draw=(f,r=.04,c=blue,n=74)=>tube(curve(f,n),r,c);
  function xy(x,y,X,Y,c=iron,r=.038,z=0){rail([x,y,z],[X,Y,z],c,r)}
  function vec(x,y,X,Y,c=orange,r=.052,z=0){arrow([x,y,z],[X,Y,z],c,r)}
  function path(pts,c=iron,r=.038,z=0){wire(pts.map(([x,y])=>[x,y,z]),c,r)}
  function graph(y=0){
    eye=[1.6,2.1,10];box(0,1.3,-.22,6.1,3.08,.15,chalk,.07);
    vec(-2.68,y,2.82,y,ink,.031);vec(-2.68,0,-2.68,2.69,ink,.031);
    repeat(9,i=>xy(-2.2+i*.52,y-.047,-2.2+i*.52,y+.047,iron,.014));
    repeat(5,i=>xy(-2.74,.44+i*.44,-2.62,.44+i*.44,iron,.014))
  }
  const plot=(f,c=blue,z=.108,r=.043)=>draw(t=>[-2.68+5.3*t,f(t),z],r,c,164);
  const ringDot=(a,r,x,y,c=blue,z=0)=>ball(x+r*cos(a),y+r*sin(a),z,.105,c);
  function railTop(w=5,h=3.3){
    box(0,h,0,w,.18,.52,ink);for(let x of [-w*.4,w*.4])box(x,h+.1,0,.15,.04,.23,silver)
  }
  function pend(x,y,l,a,c=blue){
    const X=x+l*sin(a),Y=y-l*cos(a);
    ball(x,y,0,.098,silver);xy(x,y,X,Y,ink,.024);ball(X,Y,0,.313,c)
  }
  function ticks(x,y,w,n=21,z=.06){
    box(x+w/2,y,z,w+.16,.36,.088,chalk);
    repeat(n,i=>box(x+w*i/(n-1),y+.08*(i%5!==0),z+.05,.023,i%5?.158:.296,.018,ink,0))
  }
  function vessel(x,r,h,f=.64,c=aqua){
    rod([x,0,0],[x,h,0],r,glass(cyan,.14),r,true);ring(x,h,0,r,.035,silver);
    rod([x,.03,0],[x,h*f,0],r*.985,glass(c,.31));ring(x,.03,0,r,.042,iron);
    repeat(5,i=>box(x+r*.43,h*(i+1)/6,r*.903,i%2?.113:.19,.023,.039,ink))
  }
  function thermo(x,y,z,a=.62,h=2.5){
    rod([x,y,z],[x,y+h,z],.092,chalk);
    rail([x,y,z+.082],[x,y+a*h,z+.082],red,.043);ball(x,y,z+.071,.113,red);
    repeat(8,i=>box(x+.048,y+h*(.13+.1*i),z+.084,.077,.02,.017,ink))
  }
  function meter(x,y,angle=.58,width=1){
    rotate(()=>{
      box(0,0,0,1.91,1.45,.64,ink,.125);box(0,.118,.326,1.61,.947,.04,chalk,.095);
      repeat(11,i=>{let a=(i-5)*.154;xy(.77*sin(a),-.34+.77*cos(a),.867*sin(a),-.34+.867*cos(a),ink,i%5?.016:.029,.364)});
      xy(0,-.305,.82*sin(angle),-.305+.82*cos(angle),red,.029,.4);ball(0,-.306,.39,.084,iron);
      for(let k of sides)rod([k*.58,-.515,.3],[k*.58,-.515,.47],.093,k===1?red:rubber)
    },[x,y,0],[0,0,0],width)
  }
  const ramp=(x,y,w,h,d=1.2)=>{
    const tri=new T.Shape();tri.moveTo(0,0);tri.lineTo(w,0);tri.lineTo(0,h);tri.closePath();
    mesh(new T.ExtrudeGeometry(tri,{depth:d,bevelEnabled:false}),[x,y,-d/2],blue);
    for(const z of sides)xy(x,y+h,x+w,y,silver,.048,z*d/2)
  };
  function gas(x,width,h,n,c=blue,left=0,f=.99){
    repeat(n,i=>{let u=(i*.618033989+.24)%1,v=(i*.41421356+.3)%1,z=(i*.75487766+.1)%1;
      ball(x-width*.5+.118+left+(width*f-.236)*u,.148+(h-.296)*v,1.16*(z-.5),.081,c)
    })
  }
  function cylinder(x,h,c=blue,n=14,width=1.98){
    box(x,1.347,0,width,2.694,1.677,glass(cyan,.113));gas(x,width,h,n,c);
    box(x,h,0,width,.171,1.624,silver);
    box(x,.01,0,width,.125,1.736,ink);
    rod([x,h+.047,0],[x,3.22,0],.123,iron);section(x,3.217,0,.461,c);
    for(let k of sides)box(x+k*width*.5,1.34,-.81,.057,2.68,.067,iron)
  }
  const flame=(x,y,z=0)=>{
    ball(x,y,z,.23,shine(orange));rod([x,y,z],[x,y+.66,z],.229,shine(gold),0);
    rod([x,y-.38,z],[x,y-.134,z],.149,iron)
  };
  function steelPlate(x,y,w=1.81,c=iron){
    box(x,y,0,w,.193,1.489,c);for(let z of sides)box(x,y-.103,z*.619,w,.084,.138,ink)
  }
  function rotor(x,y,z,r=1){
    ring(x,y,z,r,.092,blue,"z");
    repeat(6,j=>{let a=j*PI/3;xy(x,y,x+r*cos(a),y+r*sin(a),silver,.059,z)});
    rod([x,y,z-.18],[x,y,z+.33],.168,orange)
  }
  const spectrum=["#bd2540","#ff682c","#e6b52a","#10a882","#1676ec","#6746bb"];
  function lens(x,y=1.32,r=1,concave=false){
    if(!concave)ball(x,y,0,r,glass(cyan,.445)).scale.x=.201;
    else {
      const pts=curve(t=>[.059+.178*t*t,r*t],31);
      const profile=pts.map(([w,d])=>new T.Vector2(d,w)).concat(pts.reverse().map(([w,d])=>new T.Vector2(d,-w)));
      const geo=new T.LatheGeometry(profile,68);mesh(geo,[x,y,0],glass(cyan,.31)).rotation.z=PI/2
    }
    ring(x,y,0,r,.04,iron,"x")
  }
  function benchLens(x,y=1.32,r=1){
    box(x,.106,0,.561,.213,.78,ink);xy(x,.205,x,y-r,iron,.084);lens(x,y,r)
  }
  function mic(x,y,z=0){
    section(x,0,z,.403,ink);rail([x,.083,z],[x,y-.49,z],iron,.055);
    rod([x,y-.55,z],[x,y+.115,z],.183,ink);ball(x,y+.146,z,.238,silver);
    for(let j of sides)ring(x,y+.146+j*.061,z,.223,.018,iron)
  }
  function speaker(x,y,z=0){
    box(x,y,z,.687,1.124,1.05,ink,.074);rod([x+.181,y,z],[x+.452,y,z],.137,silver,.484);
    ring(x+.449,y,z,.449,.062,rubber,"x");ball(x+.452,y,z,.158,iron)
  }
  function fronts(x,y,z,n=4,d=.421){
    repeat(n,i=>{let r=(i+1)*d;draw(t=>[x+r*cos(1.591*t-.7955),y+r*sin(1.591*t-.7955),z],.031,blue)})
  }
  function aperture(x,y=0){
    for(let s of sides)box(x,y+s*.826,0,.13,1.096,1.73,ink);
    box(x,y,0,.121,.343,1.73,ink)
  }
  function stripes(x,y,z,axis=0){
    rotate(()=>{rod([-.055,0,0],[.055,0,0],1,glass(blue,.311));ring(0,0,0,1,.064,ink,"x");
      repeat(7,j=>{let u=(j-3)*.243,a=sqrt(1-u*u);rail([.086,-a,u],[.086,a,u],iron,.037)})},[x,y,z],[axis,0,0])
  }
  function sign(x,y,z,positive,r=.217){
    ball(x,y,z,r,positive?red:blue);box(x,y,z+r,.995*r,.188*r,.031,chalk);
    if(positive)box(x,y,z+r,.188*r,.995*r,.03,chalk)
  }
  function compass(x,y,z,a){
    section(x,y,z,.678,silver);ring(x,y+.083,z,.632,.034,ink);
    for(let k of sides)rod([x,y+.181,z],[x+.573*k*cos(a),y+.181,z+.573*k*sin(a)],.111,k===1?red:blue,0);
    ball(x,y+.181,z,.086,ink)
  }
  function magnet(x,y,w=1.83){
    for(let k of sides)box(x+k*w*.25,y,0,w*.5,.62,.66,k<0?blue:red,.053);
    const u=x+w*.25,r=w*.077;
    path([[u-r,y-.158],[u-r,y+.158],[u+r,y-.158],[u+r,y+.158]],chalk,.033,.339);
    path([[x-w*.25+r,y+.15],[x-w*.25-r,y+.15],[x-w*.25-r,y],[x-w*.25+r,y],[x-w*.25+r,y-.153],[x-w*.25-r,y-.153]],chalk,.029,.339)
  }
  function parallel(x,y,d,w=3.3){
    for(let k of sides)box(x,y+k*d*.5,0,w,.108,1.746,k<0?blue:copper)
  }
  function bulb(x,y,c=gold,intensity=.39){
    rod([x,y-.619,0],[x,y-.238,0],.227,iron);
    for(let i of [0,1,2])ring(x,y-.579+i*.108,0,.23,.024,silver);
    ball(x,y,0,.514,glass(c,intensity));coil(x-.263,y,0,.526,.079,shine(c),5,"x",.024);
    for(let k of sides)xy(x+.263*k,y,x+.142*k,y-.34,iron,.022)
  }
  function field(n=5,w=4.1,z=-.539){
    repeat(n,i=>repeat(3,j=>{
      let x=w*(i/(n-1)-.5),y=.799*(j-1);
      for(let k of sides)xy(x-.076,y-.076*k,x+.076,y+.076*k,iron,.023,z)
    }))
  }
  function beam(){
    rod([-2.469,0,0],[-1.879,0,0],.28,iron);ring(-1.873,0,0,.237,.052,ink,"x");
    box(2.267,0,0,.103,2.271,1.335,glass(teal,.354));box(2.363,0,0,.078,2.343,1.386,ink);
  }
  function solenoid(x,y,w=1.301,r=.61,n=8){
    coil(x-w*.5,y,0,w,r,copper,n,"x",.061);rod([x-w*.5-.15,y,0],[x+w*.5+.15,y,0],r*.61,iron)
  }
  switch(code){
    case "M01":
      tracks();trolley(1.87,blue);box(-.69,.58,0,3.53,.032,.502,chalk);box(-2,.92,0,1.17,.55,.95,iron,.09);
      repeat(9,i=>ball(-1.42+.0361*i*i,.605,.04,.029,ink));vec(.29,1.12,2.45,1.12);eye=[2,5.7,10];break;
    case "M02":
      platform();box(-2.27,1.11,0,.87,2.22,1.35,iron);
      eye=[1.1,1.9,10];draw(t=>[-1.59+4.1*t,2.23-2.06*t*t,0],.021,blue);
      repeat(6,j=>{let y=2.23-2.06*(j/5)**2;ball(-1.59,y,0,.128,orange);if(j)ball(-1.59+.82*j,y,0,.156,blue)});vec(-1.4,2.23,-.12,2.23,teal);break;
    case "M03":
      for(let y of [0,2.94])box(0,y,0,2.74,.19,1.98,ink);for(let k of sides)for(let j of sides)box(k*1.25,1.48,j*.88,.13,2.98,.13,silver);
      box(0,1.45,-.94,2.46,2.82,.1,glass());box(0,.28,0,1.73,.356,1.41,blue,.09);box(0,.285,.705,.82,.22,.019,aqua);
      bob(0,.47,0,1.37,orange);xy(0,3,0,3.68);vec(2,0,2,2.94,teal,.085);break;
    case "M04":
      vessel(0,1.37,3,.825);xy(0,1.6,0,3.62,ink,.023);box(0,1.28,0,1.05,.86,1.02,copper);
      for(let j of [-1,0,1]){vec(.362*j,.1,.362*j,.815,blue,.039,.65);vec(.362*j,2.21,.362*j,1.77,blue,.031,.65)}
      vec(1.82,.79,1.82,2.91,teal,.076);break;
    case "M05":
      graph();for(const [j,c] of [[.15,blue],[.067,orange]])plot(t=>.159/j*exp(-(((t-.5)/j)**2)),c,j);break;
    case "M06":
      eye=[1.8,6,10];ring(-1.4,0,.7,.359,.092,iron);for(let [a,b,c] of [[2.91,0,blue],[1.12,-2.22,teal],[4.03,-2.22,orange]])arrow([-1.4,.03,.7],[-1.4+a,.03,.7+b],c,.075);
      dash(curve(t=>[1.51+t*1.12,.02,.7-t*2.22],15),.025,teal);dash(curve(t=>[-.28+2.91*t,.02,-1.52],15),.025,blue);break;
    case "M07":
      tracks();trolley(-1.54,blue);trolley(1.54,orange);coil(-.75,.32,0,1.5,.174,silver,6);
      for(let k of sides)vec(k*.4,1.19,k*2.5,1.19,k<0?orange:blue,.063);break;
    case "M08":
      platform();box(-1,.47,0,1.89,.94,1.28,wood);box(-1,.068,0,1.9,.137,1.31,rubber);
      coil(-.04,.49,0,1.71,.212,iron,9);vec(1.58,.69,2.98,.69,blue,.072);vec(-1,.156,-2.8,.156,orange,.062,.74);break;
    case "M09":
      railTop(5,3.6);repeat(3,i=>{let x=(i-1)*1.7,h=2.14-.62*i;coil(x,h,0,3.56-h,.205,silver,8,"y",.039);bob(x,h-.54-.18*i,0,.47+i*.18,i===1?blue:orange)});break;
    case "M10":
      platform(5);for(let x of [-2.1,1.83])box(x,-.874,0,.278,1.333,1.374,iron);trolley(-.79,blue);pulley(2.62,.13,0,.32);path([[.02,.45],[2.62,.45],[2.94,.13],[2.94,-.7]],ink,.024);bob(2.94,-1.46,0,.676);vec(-1.1,1.17,.71,1.17,teal,.061);break;
    case "M11":
      box(-1.38,1.51,0,.159,3.02,.16,silver);box(-1.26,.062,0,1.61,.125,1.82,ink);
      for(let y of [.74,2.36]){box(-.91,y,0,1.135,.203,1.39,blue);for(let k of sides)box(-.37,y,k*.583,.761,.21,.24,blue);rod([-.18,y,-.46],[-.18,y,.46],.019,shine(red))}
      meter(1.58,1.16,.267,.94);ball(-.18,1.678,0,.211,copper);vec(.427,2.67,.427,1.615,teal);break;
    case "M12":
      eye=[1.74,2.32,10];platform();rod([-2.63,.24,0],[-1.87,.659,0],.263,ink);
      dash(curve(t=>[-1.85+4.15*t,.666+2.28*t,0],23),.017,iron);draw(t=>[-1.85+4.15*t,.666+2.28*t-1.68*t*t,0],.038,blue);
      ball(2.3,2.946,0,.242,glass(orange,.34));ball(2.3,1.266,0,.242,orange);ball(.225,1.386,0,.155,blue);vec(2.3,2.691,2.3,1.578,orange);break;
    case "M13":
      tracks();box(-1.3,.4,0,1.44,.8,1,wood);vec(-.587,.38,1.741,2.08,orange,.069);vec(-.57,.385,1.74,.385,blue);
      dash(curve(t=>[1.741,.403+1.67*t,0],11),.02,iron);break;
    case "M14":
      graph();repeat(10,i=>{let h=.295+.202*i;box(-2.41+.52*i,h*.5,.081,.494,h,.18,glass(blue,.52))});
      plot(t=>.194+2.08*t,orange,.281);break;
    case "M15":
      platform();box(0,.41,0,3.83,.82,1.21,blue);box(-.23,1.218,0,1.64,.795,1,orange);
      vec(1.914,.433,3.16,.433,teal,.073);vec(-.46,.926,.824,.926,red,.047,.64);vec(-.46,.712,-1.744,.712,orange,.047,.66);break;
    case "M16":
      tracks();trolley(-1.83,blue);trolley(1.5,orange);coil(-1.02,.37,0,.68,.142,iron,4);
      vec(-1.4,1.236,-2.5,1.236,blue);vec(1.15,1.236,2.83,1.236,orange);ball(-.165,1.04,0,.123,teal);vec(-.165,1.04,.573,1.04,teal,.04);break;
    case "M17":
      railTop(4.43,3.19);pend(-.65,3.1,2.61,-.41,blue);dash(curve(t=>[-.65+2.61*sin(.88*t-.41),3.1-2.61*cos(.88*t-.41),0],21),.031,orange);
      ring(1.43,1.11,0,.674,.101,silver,"z");rod([1.43,1.11,-.164],[1.43,1.11,0],.671,chalk);vec(1.43,1.11,1.782,1.53,red,.038,.049);box(1.43,1.957,0,.311,.157,.23,ink);break;
    case "M18":
      eye=[1.7,2.48,10];ring(-.67,1.47,0,1.42,.046,iron,"z");
      for(let t of [.17,.91]){let x=-.67+1.42*cos(t),y=1.47+1.42*sin(t);ball(x,y,0,.147,t<.5?blue:orange);vec(x,y,x-1.53*sin(t),y+1.53*cos(t),t<.5?blue:orange,.056)}
      vec(2.51,.7,2.25,2.21,blue);vec(2.51,.7,1.302,1.64,orange);vec(2.25,2.21,1.302,1.64,teal);break;
    case "M19":
      eye=[2,2.5,10];for(let k of sides){let x=1.49*k;ring(x,1.32,0,1.24,.023,silver,"z");ball(x,1.32,0,.113,ink);
      if(k<0)wire([[x,1.32,0],[x+.438,1.412,0],[x+.971,1.87,0]],iron,.027);else xy(x,1.32,x+.71,2.337,iron,.089);
      ball(x+(k<0?.971:.71),k<0?1.87:2.337,0,.234,k<0?blue:orange)}break;
    case "M20":
      railTop(3.9,3.7);pulley(.683,2.81,0,.522);pulley(-.38,1.32,0,.538);
      xy(.68,2.81,.68,3.67,ink,.064,-.218);path([[-.923,3.62],[-.923,1.31],[-.38,.78],[.16,1.31],[.16,2.81],[.683,3.34],[1.205,2.81],[1.205,1.69]],ink,.032);
      bob(1.205,.923,0,.672);bob(-.38,-.033,0,.639,blue);break;
    case "M21":
      platform(6.13);ramp(-2.07,0,4.5,2.01);rotate(()=>box(0,0,0,1.06,.718,1,orange),[-.377,1.653,0],[0,0,-.42]);
      vec(-.67,.296,-2.42,.296,teal,.059,.69);vec(.29,1.457,1.893,.743,orange,.058);break;
    case "M22":
      railTop(4.67,2.95);for(let x of [-.575,.6])xy(x,2.95,x,1.143,ink,.028);
      box(0,.86,0,1.57,.941,1.092,wood);ball(-1.54,.889,0,.18,blue);vec(-2.73,.889,-1.773,.889,blue);
      draw(t=>[2.09*sin(t),2.95-2.09*cos(t),0],.023,orange);vec(1.494,1.477,1.931,1.998);break;
    case "M23":
      eye=[1,2,10];platform(6.44);dash(curve(t=>[-2.83+5.51*t,.207+(t<.51?2.121*(1-(t/.51)**2):1.467*(1-((t-.755)/.245)**2)),0],47),.034,blue);
      ball(-2.83,2.328,0,.204,blue);ball(-.02,.207,0,.204,orange);ball(1.33,1.674,0,.204,teal);break;
    case "M24":
      for(let k of sides)vessel(k*1.45,1.136,2.43,.721);rotate(()=>box(0,0,0,1.22,1.19,1.22,glass("#97eaf6",.69),.14),[-1.45,1.253,0],[0,.39,0]);
      xy(-2.83,1.752,2.83,1.752,blue,.025,1.22);eye=[1.1,3.25,10];break;
    case "M25":
      railTop();pend(-1.54,3.18,2.56,-.476,orange);pend(1.17,3.18,2.56,.13,blue);
      coil(-1.98,2.29,0,3.27,.152,silver,11);break;
    case "M26":
      tracks();pulley(-1.56,.598,0,.597);pulley(1.41,.598,0,.597);
      for(let x of [-1.56,1.41])vec(x,1.495,x+1.16,1.495,teal,.052);
      vec(-1.59,.121,-2.56,.121,orange,.038,.449);ring(1.41,.598,.265,.46,.034,orange,"z",PI*1.37);vec(1.69,.956,1.916,.678,orange,.041,.268);break;
    case "M27":
      platform(4.85,2.02);rod([-.69,1,-.64],[-.69,1,.64],.427,wood);
      for(const z of [-.67,.67]){rod([-.69,1,z-.071],[-.69,1,z+.071],1,blue);ring(-.69,1,z+Math.sign(z)*.082,.71,.044,silver,"z");ball(-.69,1,z*1.12,.126,iron)}
      wire([[-.81,.586,0],[1.46,1.214,0]],orange,.039);vec(1.46,1.214,2.738,1.568,orange,.062);eye=[4.66,3.382,10];break;
    case "M28":
      section(0,0,0,1.34,ink);rotate(()=>{xy(0,.057,0,2.61,silver,.086);section(0,1.53,0,.943,blue);ring(0,1.53,0,.947,.121,gold);ball(0,2.63,0,.166,orange)},[0,0,0],[0,0,-.43]);
      ring(0,2.41,0,1.122,.027,teal,"y",5.65);arrow([1.122,2.41,0],[1.122,2.41,-.71],teal,.06);eye=[3.6,4.9,10];break;
    case "M29":
      space=true;eye=[2.39,6.21,10];ball(-1,0,0,.727,blue);ring(-1,0,0,1.217,.029,aqua);
      ring(-1,0,0,2.566,.026,silver);draw(t=>[-.325-1.892*cos(t*PI),0,1.768*sin(t*PI)],.041,orange);
      ball(1.566,0,0,.18,shine(gold));arrow([1.566,0,0],[1.566,0,-1.28],gold,.061);break;
    case "M30":
      rotate(()=>{platform(5.88);box(-.793,.362,0,1.141,.722,1.14,orange);coil(.168,.367,0,2.399,.314,iron,8,"x",.061);box(2.749,.437,0,.183,.943,1.382,blue)},[0,1.35,0],[0,0,-.369]);
      vec(-1.72,2.713,-.61,2.28,teal);break;
    case "T01":
      vessel(-.18,1.27,2.233);thermo(-.825,.516,-.37,.68,2.727);ring(-.18,.573,0,1.27,.057,silver);
      bob(.359,.73,.19,.679,copper);xy(.36,1.511,.36,2.871,iron,.029,.194);bob(1.97,.02,0,.679,copper);break;
    case "T02":
      graph();path([[-2.68,.079],[-2.331,.601],[-1.48,.601],[-.54,1.94],[1.88,1.94],[2.59,2.526]],orange,.053,.16);
      box(-1.91,.307,.366,.361,.373,.38,glass(blue,.68));repeat(4,i=>ball(.05+i*.421,2.331,.23,.083,cyan));break;
    case "T03":
      for(let j of sides)rotate(()=>cylinder(0,1.21,j===1?red:blue,18),[0,1.4+j*.711,0],[0,0,PI/2],.577);
      vec(-2.8,2.094,-2.09,2.094,orange,.05);vec(-2.51,.689,-2.093,.689,teal,.043);eye=[1.5,2.32,10];break;
    case "T04":
      vessel(0,1.16,2.08,.78);xy(0,.217,0,3.032,iron,.077);coil(0,2.389,0,.547,.18,copper,5,"y");
      repeat(3,i=>rotate(()=>box(0,.9,0,2.005,.652,.06,blue),[0,0,0],[0,i*PI/3,0]));
      for(let k of sides){pulley(k*2.122,2.412,0,.266);path([[0,2.68],[k*2.122,2.68],[k*2.39,2.41],[k*2.39,1.43]],ink,.023);bob(k*2.39,.663,0,.647)}
      eye=[2.7,4.37,10];break;
    case "T05":
      platform(4.7);for(let k of sides){box(k*1.003,.682,0,2,1.363,1.37,k<0?copper:blue,.081);thermo(k*1.231,1.339,0,k<0?.88:.36,1.687)}
      vec(-.84,.667,.865,.667,shine(gold),.073,.774);break;
    case "T06":
      for(let k of sides){box(k*1.364,.396,0,2.331,.791,1.801,k<0?silver:wood,.08);
      let a=[k*1.61,2.551,-.5],b=[k*1.19,1.061,.154];rod(a,b,.309,"#edb27d");ball(...b,.313,"#edb27d");ball(...a,.31,"#edb27d");
      repeat(k<0?3:1,i=>vec(k*1.221+(i-(k<0?1:0))*.454,.749,k*1.221+(i-(k<0?1:0))*.454,k<0?.049:.364,red,.044,.988))}
      repeat(3,i=>xy(.36,.176+.228*i,2.36,.22+.216*i,"#8d5835",.022,.912));break;
    case "T07":
      box(0,1.73,0,4.33,2.344,1.512,glass(cyan,.21));steelPlate(0,.475,4.38);flame(-1.25,.018);
      draw(t=>[-1.45*cos(t*PI),1.767+.852*sin(t*PI),0],.069,orange);draw(t=>[1.45*cos(t*PI),1.767-.852*sin(t*PI),0],.069,blue);
      vec(-1.45,1.84,-1.31,2.34,orange,.082);vec(1.448,1.712,1.309,1.192,blue,.082);break;
    case "T08":
      for(const k of sides){rod([k*1.364,.088,0],[k*1.364,1.899,0],.78,k<0?rubber:silver);section(k*1.364,1.934,0,.779,iron);thermo(k*1.364,1.938,0,k<0?.428:.747,1.412);
      repeat(k<0?4:1,j=>pulse(k*2.221,.36+j*.444,0,.847,orange,k<0?PI:0))}
      eye=[1.21,3.1,10];break;
    case "T09":
      cylinder(-.654,1.891,blue,18);box(-.654,.93,0,2.42,1.883,1.951,glass(cyan,.192));thermo(1.14,.287,0,.745,2.889);
      rotate(()=>ticks(0,0,3,24),[-2.087,0,.91],[0,0,PI/2]);break;
    case "T10":
      box(0,1.239,0,4.801,2.479,1.558,glass(cyan,.134));gas(0,4.3,2.461,23,blue);box(2.4,1.24,0,.144,2.484,1.581,iron);
      ball(2.096,1.331,.489,.189,orange);vec(.76,.59,1.96,1.263,orange,.045,.493);vec(1.96,1.45,.76,2.12,teal,.045,.493);vec(2.57,1.35,3.4,1.35,red,.053);break;
    case "T11":
      for(const k of sides){cylinder(k*1.482,k<0?1.338:2.082,k<0?orange:teal,14);flame(k*1.482,-.723);if(k<0)for(let j of sides)box(-1.482+j*.917,1.491,0,.328,.168,1.816,red)}
      vec(2.748,1.213,2.748,2.273,teal,.05);break;
    case "T12":
      box(-1.93,1.083,0,3.22,2.167,1.66,glass(cyan,.13));steelPlate(-1.93,0,3.27);gas(-1.93,3.191,2.163,16);
      box(-1.93,2.556,0,.084,1.311,1.68,silver);vec(-2.47,1.029,-1.314,1.029,blue);cylinder(1.637,1.94,orange,16);vec(2.883,.88,2.883,2.48,teal,.075);break;
    case "T13":
      graph();box(-.083,.34,.074,3.964,.681,.117,glass(cyan,.61));box(-.083,1.468,.075,3.957,1.582,.121,glass(gold,.326));
      path([[-2.06,2.265],[1.897,2.265],[1.897,.675]],orange,.051,.213);
      path([[-2.06,2.265],[-2.06,.675],[1.897,.675]],blue,.051,.213);
      for(let [x,y] of [[-2.06,2.265],[1.897,.675]])ball(x,y,.213,.123,ink);break;
    case "T14":
      box(-.672,2.996,0,3.343,.498,1.28,red,.136);box(-.672,0,0,3.343,.498,1.28,blue,.136);
      rotor(-.672,1.499,0,.617);vec(-.672,2.741,-.672,2.147,orange,.111);vec(-.672,.858,-.672,.263,cyan,.072);vec(.102,1.499,2.187,1.499,teal,.101);break;
    case "T15":
      vessel(-.73,1.21,2.65,.533);repeat(21,j=>ball(-.73+.89*sin(j*4.231),.27+(j*.47)%2.26,.52*cos(j*2.74),.072+.06*(j%4)/3,glass("#f4fcff",.888)));
      meter(1.74,1.36,-.569,.912);section(-.73,2.692,0,1.22,silver);path([[-.73,2.72],[-.73,3.17],[1.74,3.17],[1.74,2.03]]);
      flame(-.73,-.663);break;
    case "T16":
      rod([-1.366,0,0],[-1.366,2.616,0],.477,iron);box(.78,1.335,0,1.97,2.651,.071,glass(cyan,.335));
      repeat(29,i=>{let x=-.073+(i*.618%1)*1.692,y=.199+2.28*(i*.414%1);ball(x,y,.103,.071+i%3*.029,glass(blue,.673))});thermo(-1.362,.327,.446,.295,2.797);break;
    case "T17":
      platform(4.453);for(let k of sides)thermo(k*1.021,.348,.026,k<0?.444:.813,3.285);
      vessel(-1.021,.67,.91,.49);coil(-1.021,.281,0,.824,.146,cyan,10,"y");repeat(4,i=>ball(-1.367-.12*i,1.267+.35*i,0,.078,cyan));break;
    case "T18":
      box(0,1.142,0,5.013,2.283,1.61,glass(cyan,.134));steelPlate(0,0,5.073);gas(-1.238,2.451,2.244,23,blue);gas(1.238,2.451,2.244,15,orange);
      box(0,2.533,0,.118,1.659,1.64,iron);vec(-.765,.882,.756,.882,teal,.052,.786);break;
    case "T19":
      graph();plot(t=>t<.32?.275+6.11*t:.328+1.902*exp(-1.758*(t-.32)));dash(curve(t=>[-2.68+1.701*t,.279+2.251*t,.154],15),.036,orange);
      repeat(9,i=>{let t=.318+.081*i;ball(-2.68+5.3*t,.328+1.902*exp(-1.758*(t-.32)),.112,.085,orange)});break;
    case "T20":
      platform(6.151);rotor(1.484,1.56,0,1.343);box(1.484,.7,-.37,.251,1.392,.283,iron);
      for(let j of sides){let x=-1.606+.691*j;rod([x,.27,0],[x,1.672,0],.554,glass(j<0?red:blue,.357));section(x,.349,0,.563,j<0?red:blue);section(x,1.136+j*.261,0,.534,iron);xy(x,1.136+j*.26,x,2.059+j*.26,silver,.066);xy(x,2.059+j*.26,1.484+j*.407,1.665+j*.39,iron,.065,.23)}
      wire([[-2.3,.508,0],[-2.3,.508,.756],[-.93,.508,.756],[-.93,.508,0]],copper,.09);break;
    case "W01":
      graph(1.39);wave(-2.658,1.39,.131,5.217,.932,1.67,blue);xy(.364,.173,.364,2.561,orange,.022,.19);
      ball(.364,1.39+.932*sin(tau*1.67*3.022/5.217),.196,.126,red);vec(-1.523,2.517,-.175,2.517,blue,.045,.12);break;
    case "W02":
      eye=[1.24,2,10];xy(-3,0,3,0,iron,.024);draw(t=>[-3+6*t,1.166*exp(-(((t-.237)/.079)**2)),0],.064,blue);
      draw(t=>[-3+6*t,-1.061*exp(-(((t-.763)/.079)**2)),0],.057,orange);
      vec(-1.529,1.487,-.099,1.487,blue);vec(1.529,-1.376,.099,-1.376,orange);break;
    case "W03":
      eye=[3.3,10,7.1];box(0,0,0,5.923,.29,3.77,glass(cyan,.385));box(0,-.195,0,6,.092,3.87,silver);
      for(let k of sides)box(-.491,.278,k*1.08,.189,.293,1.549,ink);
      repeat(4,j=>rail([-2.69+j*.547,.187,-1.66],[-2.69+j*.547,.187,1.66],blue,.04));
      repeat(5,j=>{let r=.479+j*.532,a=Math.asin(Math.min(1,1.72/r));draw(t=>[-.491+r*cos(a*(2*t-1)),.187,r*sin(a*(2*t-1))],.042,blue)});break;
    case "W04":
      rod([-2.534,0,0],[2.16,0,0],.609,glass(cyan,.214),.609,true);ring(2.16,0,0,.61,.055,silver,"x");rod([-2.55,0,0],[-1.193,0,0],.578,glass(blue,.721));
      for(let k of sides)draw(t=>[-1.193+3.68*t,k*.447*sin(PI*.5*t),0],.041,k>0?blue:orange);
      ticks(-2.43,-1.036,4.6,25);path([[2.296,.759],[3.019,.759],[3.019,-.74],[2.296,-.74]],iron,.091);xy(3.02,0,3.716,0,iron,.104);break;
    case "W05":
      tracks();benchLens(0);box(2.482,1.254,0,.127,2.26,1.81,chalk);box(2.48,.131,0,.68,.264,1.208,ink);
      vec(-2.487,1.32,-2.487,2.073,orange,.052);path([[-2.487,2.073],[0,2.073],[2.413,.585]],orange,.028);xy(-2.487,2.073,2.413,.585,teal,.023);
      vec(2.404,1.32,2.404,.585,blue,.049);eye=[-3.45,2.429,10];break;
    case "W06":
      repeat(29,j=>ball(-3.19+.228*j+.232*sin(j*.45),1.15,0,.09,j===10?orange:blue));
      wave(-3.19,-.39,0,6.384,.708,28*.45/tau,blue);xy(-3.17,-.39,3.27,-.39,iron,.024);
      vec(-1.136,.854,-1.136,-.804,orange,.044);break;
    case "W07":
      box(-2.66,1.606,0,.59,1.081,.841,ink,.093);pulley(2.43,1.37,0,.24);
      for(let k of sides)wave(-2.372,1.611,0,4.802,k*.563,1.5,k<0?orange:blue);
      repeat(4,j=>ball(-2.372+4.802*j/3,1.611,0,.091,iron));xy(2.67,1.371,2.67,.67,ink,.024);bob(2.67,-.088,0,.694);break;
    case "W08":
      speaker(-2.67,1.018);eye=[3,3.37,10];wave(-1.868,1.874,0,4.627,.418,1.483,blue);
      wave(-1.868,.628,0,4.627,.23,2.966,orange);draw(t=>[-1.868+4.627*t,-.513+.418*sin(1.483*t*tau)+.23*sin(2.966*t*tau),0],.054,teal,132);break;
    case "W09":
      platform();mic(-.9,1.121);mic(2.263,1.121);speaker(-2.49,1.124);fronts(-2.051,1.146,0,3,.347);ticks(-.998,.249,3.262,21,.61);vec(-.569,1.891,2.056,1.891,blue);break;
    case "W10":
      eye=[2.637,2.465,10];path([[-2.011,0],[-2.011,1.108],[2.011,1.108],[2.011,0]],blue,.153);
      path([[-2.011,0],[-2.011,-1.378],[2.011,-1.378],[2.011,0]],cyan,.153);
      path([[-2.011,-.746],[-2.011,-1.389],[2.011,-1.389],[2.011,-.746]],copper,.185);
      for(let k of sides)xy(k*2.011,0,k*2.873,0,iron,.171);vec(0,-.48,0,-1.171,orange,.061);break;
    case "W11":
      eye=[6,7.91,10];for(let j of sides){speaker(-2.45,1.02,1.37*j);
      rotate(()=>fronts(0,0,0,4,.813),[-1.946,1.02,1.37*j],[PI/2,0,0])}
      mic(1.944,1.096,.161);arrow([1.92,1.52,-.752],[1.92,1.52,1.348],teal,.05);break;
    case "W12":
      box(0,1.25,0,.081,2.506,1.83,glass(cyan,.37));for(let z of sides)xy(0,.02,0,2.5,iron,.05,.903*z);
      vec(-1.971,0,-1.971,1.327,orange,.104);vec(1.971,0,1.971,1.327,glass(blue,.4),.104);
      for(let k of [-.61,.69]){path([[-1.971,1.327],[0,1.327+k],[-2.507,1.327+2.273*k]],blue,.029);dash(curve(t=>[1.971*t,1.327+k*(1-t),0],15),.031,iron)}
      eye=[-3.8,2.65,10];break;
    case "W13":
      box(0,.876,0,5.632,1.752,1.51,glass(aqua,.263));ball(-.981,.321,0,.241,orange);ball(-.981,.906,0,.208,glass(orange,.458));
      for(let u of [.716,1.162]){path([[-.981,.321],[-.981+u,1.75],[-.981+u*2.41,2.943]],blue,.042);dash(curve(t=>[-.981+u*t,.906+.844*t,0],11),.023,iron)}break;
    case "W14":
      lens(0,1.121,1.231,true);xy(-3,1.121,3,1.121,silver,.022);vec(-2.571,1.121,-2.571,1.77,orange,.055);vec(-1.172,1.121,-1.172,1.418,blue,.049);
      path([[-2.571,1.77],[0,1.77],[2.604,2.553]],orange,.031);xy(-2.571,1.77,2.604,.464,teal,.03);dash(curve(t=>[-2.17*t,1.77-.65*t,0],13),.025,orange);break;
    case "W15":
      ball(1.03,1.429,0,1.4,glass(cyan,.174));lens(-.001,1.429,.739);lens(-1.061,1.429,1.128,true);ring(-.196,1.429,0,.557,.123,blue,"x");
      for(let k of sides)path([[-2.642,1.429+k*.485],[-1.061,1.429+k*.485],[0,1.429+k*.677],[2.418,1.429]],orange,.032);
      ball(2.418,1.429,0,.112,red);break;
    case "W16":
      eye=[-4.1,3.1,10];aperture(-1.746);box(2.377,0,0,.144,2.801,1.917,ink);
      repeat(7,i=>box(2.296,(i-3)*.391,0,.031,.179,1.721,shine(cyan)));for(let k of sides)for(let j of [-1,0,1])xy(-1.765,k*.232,2.295,j*.781,k===1?cyan:blue,.021);break;
    case "W17":
      for(let j=-6;j<=6;j++)box(-1.52,.207*j,0,.138,.12,1.784,ink);
      for(let j of [-1,0,1])vec(-3,.759*j,-1.74,.759*j,iron,.041);
      for(let k of sides)repeat(6,i=>xy(-1.43,0,2.72,k*(1.661-.246*i),spectrum[i],.051));xy(-1.43,0,2.72,0,iron,.035);break;
    case "W18":
      rod([-2.69,0,0],[2.692,0,0],.827,glass(cyan,.146),.827,true);rod([-2.69,0,0],[2.69,0,0],.558,glass(cyan,.166),.558,true);
      for(let k of sides)for(let r of [.56,.826])ring(2.693*k,0,0,r,.031,iron,"x");
      path([[-3.364,-.712],[-1.997,.549],[-.821,-.549],[.355,.549],[1.531,-.549],[2.707,.549],[3.34,1.134]],shine(orange),.052);break;
    case "W19":
      tracks();benchLens(0);box(0,1.81,0,.467,1.047,1.928,ink);
      vec(-2.486,1.32,-2.486,2.094,orange,.052);for(let h of [.468,.872,1.203])path([[-2.486,2.094],[0,h],[2.479,.549]],teal,.032);
      vec(2.479,1.32,2.479,.549,blue,.056);break;
    case "W20":
      eye=[2.16,6.314,10];tracks();trolley(1.534,orange,true);repeat(5,j=>ring(1.534-.461*j,.705,0,.573+j*.587,.031,blue));mic(1.193,1.11,2.997);break;
    case "W21":
      speaker(-2.7,0);fronts(-2.27,0,0,4,.368);box(2.476,0,0,.383,3.119,1.481,iron);
      vec(-.486,.793,2.163,.793,blue,.063);vec(2.163,-.789,-.776,-.789,orange,.063);break;
    case "W22":
      lens(-1.683,1.285,1.22);lens(1.851,1.285,.719);xy(-2.865,1.285,2.681,1.285,iron,.024);
      for(let k of sides)path([[-2.813,1.285+k*.948],[-1.683,1.285+k*.948],[1.851,1.285-k*.441],[2.782,1.285-k*.441]],orange,.034);break;
    case "W23":
      eye=[6.95,3.49,10];repeat(3,i=>stripes(2.386*(i-1),1.106,0,i*PI/4));xy(-3.68,1.106,0,1.106,orange,.077);xy(0,1.106,2.386,1.106,orange,.053);xy(2.386,1.106,3.577,1.106,orange,.034);break;
    case "W24":
      ball(0,0,0,1.476,glass(cyan,.178));eye=[1.281,1.08,10];xy(-4.977,1.271,-.751,1.271,gold,.054);
      path([[-.751,1.271],[1.378,.53],[.294,-1.446]],orange,.039);repeat(6,j=>xy(.294,-1.446,-1.23,-2.837+j*.111,spectrum[j],.036));break;
    case "W25":
      eye=[3.39,10,5.61];platform(5.82,4.382);rod([-2.67,.584,0],[-1.96,.584,0],.265,ink);
      box(0,.583,0,.086,1.104,1.721,glass(blue,.447)).rotation.y=-PI/4;
      box(2.149,.583,0,.154,1.104,1.627,silver);box(0,.583,-1.772,1.41,1.101,.142,silver);
      xy(-1.994,.583,2.076,.583,shine(red),.049);rail([0,.583,-1.757],[0,.583,1.731],shine(red),.049);
      rod([0,.584,1.709],[0,.584,2.002],.457,ink);break;
    case "W26":
      eye=[3.31,8.356,6];box(0,0,0,4.038,.132,3.883,glass(blue,.223));ball(0,.277,0,1.899,glass(aqua,.239)).scale.y=.159;
      repeat(7,j=>ring(0,.153,0,sqrt(j+1)*.636,.045,blue));ball(0,.154,0,.141,ink);ticks(-1.948,.232,3.922,25,2.19);break;
    case "W27":{
      eye=[3.89,6.154,10];const nx=70,nz=48,pts=[],cols=[],ind=[];
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
        let a=i/nx,b=j/nz,h=sin(3*PI*a)*sin(2*PI*b),c=new T.Color(blue).lerp(new T.Color(chalk),1-abs(h));
        if(h>0)c.set(orange).lerp(new T.Color(chalk),1-h);
        pts.push((a-.5)*5,.626*h,(b-.5)*3);cols.push(c.r,c.g,c.b);
        let k=j*(nx+1)+i;if(j&&i)ind.push(k,k-1,k-nx-2,k,k-nx-2,k-nx-1)
      }
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pts,3));g.setAttribute("color",new T.Float32BufferAttribute(cols,3));g.setIndex(ind);g.computeVertexNormals();
      mesh(g,[0,0,0],mat(chalk,{vertexColors:true,side:T.DoubleSide}));wire([[-2.5,0,-1.5],[-2.5,0,1.5],[2.5,0,1.5],[2.5,0,-1.5],[-2.5,0,-1.5]],ink,.068);break;
    }
    case "W28":
      eye=[3.855,3.646,10];repeat(5,j=>{let r=.368+j*.334,x=2.397-r*1.857;ball(x,0,0,r,glass(blue,.096));ring(x,0,0,r,.028,blue,"z")});
      rod([-1.4,0,0],[2.397,0,0],2.426,glass(orange,.096),0,true);ball(2.397,0,0,.168,orange);vec(2.51,0,3.419,0,orange,.056);break;
    case "E01":
      eye=[2.24,10,5.125];box(0,0,0,6,.125,3.649,ink);
      for(let k of sides){let x=1.632*k;section(x,.189,0,.217,k<0?orange:blue);
      repeat(3,j=>draw(t=>[x-.112*k*j+(.423+j*.336)*cos(t*tau),.106,(.456+.521*j)*sin(t*tau)],.028,k<0?gold:aqua))}
      rail([0,.12,-1.727],[0,.12,1.727],chalk,.03);arrow([-1.326,.294,0],[1.318,.294,0],chalk,.045);break;
    case "E02":
      for(let k of sides)rotate(()=>plates(0,0),[1.686*k,0,0],[0,0,PI/2],1.35);
      path([[-1.686,-1.12],[-1.686,-1.33],[1.686,-1.33],[1.686,-1.12]],iron,.046);
      for(let k of sides){xy(k*1.686,1.12,k*.577,1.12);ball(k*.577,1.12,0,.107,ink)}
      xy(-.577,1.12,.494,1.723,copper,.067);vec(-.786,0,.757,0,teal);break;
    case "E03":
      resistor(-1.95,.223);bulb(0,.641);rod([1.269,.26,0],[2.683,.26,0],.036,silver);rod([1.581,.26,0],[2.327,.26,0],.19,rubber);ring(2.192,.26,0,.192,.031,silver,"x");
      xy(-2.682,.79,-1.358,2.103,blue,.051);draw(t=>[-.625+1.25*t,1.444+.763*sqrt(t),0],.046,orange);
      draw(t=>[1.268+1.293*t,1.026+1.249*exp(8*(t-1)),0],.043,teal);break;
    case "E04":
      magnet(-2.17,1.307,1.92);vec(-2.239,1.921,-.932,1.921,teal);coil(-.79,1.307,0,1.381,.703,copper,8,"x",.058);
      meter(2.178,1.089,-.479);wire([[-.79,2.01,0],[-.963,.139,0],[1.609,.139,.48],[1.609,.575,.48]],ink,.042);
      wire([[.591,2.01,0],[.791,.229,0],[2.758,.229,.48],[2.758,.575,.48]],red,.044);break;
    case "E05":
      for(let k of sides)box(k*2.39,1.388,0,.793,2.327,2.385,k<0?red:blue);
      rod([0,1.39,-1.98],[0,1.39,2.299],.116,iron);wire([[-1.176,1.39,1.222],[-1.176,1.39,-1.222],[1.176,1.39,-1.222],[1.176,1.39,1.222],[.21,1.39,1.89]],copper,.095);
      wire([[-1.176,1.39,1.222],[-.21,1.39,1.89]],copper,.095);
      for(let k of sides){box(k*.134,1.39,1.863,.19,.248,.526,gold);vec(1.183*k,1.391,1.183*k,1.391-k*1.181,teal,.087)}eye=[4.367,5.197,10];break;
    case "E06":
      eye=[1.444,2.316,10];for(let k of sides){rotate(()=>cell(0,0),[k*2.654,0,0],[0,0,PI/2]);
      path([[2.654*k,.789],[2.654*k,1.297],[0,1.297],[0,.822]]);path([[2.654*k,-.722],[2.654*k,-1.253],[0,-1.253],[0,-.822]]);
      resistor(k*1.327,1.297);vec(k*.757,k*.619,k*.757,-k*.619,k<0?blue:orange)}
      resistor(0,0,"#aea884",PI/2);break;
    case "E07":
      rod([-2.286,1.75,0],[1.242,1.75,0],.296,copper);box(.615,0,0,3.688,.181,1.24,blue,.07);
      repeat(4,i=>{let x=-1.209+.77*i;sign(x,1.763,.302,true,.144);sign(x+.579,.242,.239,false,.157);vec(x,1.326,x+.443,.58,teal,.038,.191)});
      vec(1.448,1.745,2.521,1.745,orange);break;
    case "E08":
      eye=[1.209,3.127,10];rod([-3.33,1.418,0],[-1.286,1.418,0],.232,blue);
      for(let k of sides){let x=.948+k*.977;section(x,.031,0,.621,ink);xy(x,.134,x,.871,iron,.122);ball(x,1.428,0,.972,silver);
      repeat(4,i=>{let a=-.942+i*.628;sign(x+k*.747*cos(a),1.428+.809*sin(a),.55,k<0,.156)})}
      vec(.134,2.701,1.759,2.701,blue);break;
    case "E09":
      eye=[1.512,2.793,10];for(let k of sides){let x=k*1.693;ball(x,0,0,1.149,k<0?silver:glass(cyan,.277));
      repeat(13,i=>{let a=i*2.4,b=(i+.5)/6.5-1,r=k<0?1.179:.988*sqrt((i*.718)%1);ball(x+r*cos(a)*sqrt(1-b*b),r*b,r*sin(a)*sqrt(1-b*b),.102,orange)});
      for(let j of sides)vec(x,j*1.206,x,j*1.788,blue,.049)}break;
    case "E10":
      eye=[1.735,2.924,10];mesh(new T.SphereGeometry(1.59,48,36,PI*.774,PI*1.479),[0,0,0],mat(silver,{side:T.DoubleSide}));
      ball(0,0,0,1.143,glass(cyan,.162));sign(.139,0,.335,true,.245);repeat(6,i=>sign(1.027*cos(tau*i/6),1.027*sin(tau*i/6),.317,false,.134));for(let k of sides)vec(1.695*k,0,2.742*k,0,orange,.077);break;
    case "E11":{
      eye=[3.1,5.94,10];const U=(x,z)=>1.482*(exp(-((x+1.394)**2+z*z))-exp(-((x-1.394)**2+z*z)));
      repeat(15,i=>draw(t=>[-3+6*t,U(-3+6*t,-1.566+.223*i),-1.566+.223*i],.031,blue));
      repeat(20,i=>draw(t=>[-2.847+.299*i,U(-2.847+.299*i,3.14*t-1.57),3.14*t-1.57],.016,cyan));
      vec(-1.04,1.546,1.067,-1.071,orange,.069,.225);break;
    }
    case "E12":
      eye=[-3.214,2.476,10];beam();parallel(-.227,0,1.832,2.117);
      xy(-1.87,-.506,-1.286,-.506,blue,.051);draw(t=>[-1.286+2.117*t,-.506+.492*t*t,0],.049,blue);
      xy(.831,-.014,2.204,.625,blue,.049);ball(2.208,.625,0,.143,shine(aqua));break;
    case "E13":
      parallel(-.806,1.195,1.558,3.091);box(1.381,1.19,0,2.981,1.322,1.703,glass(teal,.548));vec(2.314,1.152,.515,1.152,orange,.068,.996);
      for(let x of [-1.921,-1.274,-.628])vec(x,1.853,x,.521,blue,.049);break;
    case "E14":
      parallel(0,1.563,2.615,4.061);box(0,1.75,0,4.034,.563,1.735,silver);
      for(let i=-2;i<=2;i++){vec(i*.797,2.782,i*.797,2.08,blue,.041);vec(i*.797,1.444,i*.797,.394,blue,.041)}break;
    case "E15":
      for(let j=0;j<2;j++){let w=j?1.672:2.738;rod([-2.759,1.375*j,0],[w,1.375*j,0],.189+j*.179,iron);
      for(let x of [-2.642,w-.129])ring(x,1.375*j,0,.187+j*.179,.05,copper,"x")}
      ticks(-2.815,-.563,5.57,26);eye=[5.326,2.59,10];break;
    case "E16":
      for(let k of sides){let x=1.393*k;vessel(x,1.066,2.29,.688);thermo(x-.417,.617,.315,k<0?.319:.837,2.372);
      coil(x+.322,.4,0,.691,.327,k<0?copper:shine(red),5,"y",.055);for(let j of sides)xy(x+.313+j*.331,.58,x+.313+j*.331,2.621,ink,.035)}
      break;
    case "E17":
      eye=[1.21,2.664,10];meter(-1.55,1.733,.614,.998);meter(1.27,1.733,.357,.998);resistor(1.271,.418);cell(-.371,-.561);
      for(let k of sides)wire([[1.27+.83*k,.418,0],[1.27+1.05*k,.418,.248],[1.27+1.05*k,.812,.458],[1.27+.581*k,1.219,.458]],k<0?ink:red);
      wire([[.221,.418,.248],[-.966,.418,.248],[-.966,1.22,.457]],ink);
      wire([[-2.131,1.22,.457],[-2.478,.776,.322],[-2.478,-.561,0],[-1.099,-.561,0]],ink);
      wire([[.439,-.561,0],[2.319,-.561,0],[2.319,.418,.248]],red);break;
    case "E18":
      cell(-1.761,1.218);resistor(-1.674,.125);path([[-2.494,1.218],[-2.781,1.218],[-2.781,.125],[-2.5,.125]],ink);
      path([[-.939,1.218],[-.608,1.218],[-.608,.125],[-.849,.125]],red);
      path([[.138,2.054],[.138,.023],[2.763,.023]],ink,.029);xy(.138,1.91,2.592,.493,blue,.041);
      repeat(5,i=>ball(.392+.492*i,1.764-.284*i,0,.089,orange));break;
    case "E19":
      platform(6.286);ticks(-2.875,.151,5.751,41,.781);xy(-2.894,.379,2.894,.379,copper,.046,.423);
      for(let k of sides){resistor(k*1.52,1.202);path([[k*2.895,.379],[k*2.895,1.204],[0,1.204]],iron,.039,0)}
      for (let k of sides)rail([k*2.895,.379,0],[k*2.895,.379,.423],copper);
      meter(0,2.153,0,.713);wire([[0,1.2,0],[0,1.528,.425],[-.416,1.528,.425],[-.416,1.782,.332]],ink);
      wire([[.415,1.782,.332],[.779,1.658,.517],[.779,1.061,.556]],red);
      vec(.779,1.099,.779,.392,blue,.068,.528);break;
    case "E20":
      ticks(-3.117,1.636,6.234,41);xy(-3.06,1.189,3.06,1.189,copper,.053);cell(-1.887,0);meter(.066,0,.006,.906);
      path([[-2.615,0],[-3.06,0],[-3.06,1.183]],ink,.035);
      wire([[-1.057,0,0],[-.82,-.459,.437],[-.455,-.459,.437]],red);
      wire([[.589,-.459,.437],[1.69,-.459,.437],[1.69,.752,0]],ink);vec(1.69,.738,1.69,1.173,ink,.052);break;
    case "E21":
      eye=[3.85,7.88,10];section(0,-.119,0,2.481,chalk);ring(0,.023,0,1.679,.034,teal);xy(0,0,0,2.221,copper,.086);
      vec(0,1.561,0,2.768,orange,.081);repeat(4,j=>{let a=PI*j/2;compass(1.679*cos(a),.039,1.679*sin(a),a-PI/2)});break;
    case "E22":
      box(0,.246,0,4.225,.491,2.33,ink);box(0,.247,1.175,1.776,.313,.042,aqua);
      for(let k of sides)box(0,1.159,.828*k,2.454,1.373,.399,k<0?blue:red);
      xy(-3.27,1.766,3.27,1.766,copper,.08);vec(-3.382,1.766,-1.616,1.766,orange,.087);vec(0,1.825,0,3.103,teal,.078);break;
    case "E23":
      for(let j of sides){let x=1.628*j;ball(x,3.117,0,.123,iron);xy(x,3.117,x-.467,1.213,iron,.058);box(x,.389,-.558,2.475,.742,.464,blue);
      box(x-.482,1.158,0,1.509,.486,.153,copper);if(j<0)box(x-.482,.634,0,1.509,.656,.152,copper);
      else repeat(5,i=>box(x-1.104+i*.312,.624,0,.241,.71,.151,copper));vec(x-.166,1.864,x+.921,1.864,teal)}
      break;
    case "E24":
      eye=[2.146,2.327,10];box(1.376,0,-.613,3.686,2.931,.114,glass(cyan,.287));rotate(()=>field(5,3.07),[1.377,0,.038]);
      path([[-2.622,-.704],[-2.622,.704],[.969,.704],[.969,-.704],[-2.622,-.704]],copper,.084);vec(-2.36,1.212,-.581,1.212,teal,.068);vec(-.457,.704,-1.212,.704,blue,.075);break;
    case "E25":
      rod([-2.718,0,0],[2.718,0,0],.364,iron);solenoid(-1.369,0,1.785,.622,8);solenoid(1.369,0,1.785,.622,12);
      vec(-2.341,1.155,-.589,1.155,orange,.064);vec(2.341,1.155,.589,1.155,blue,.064);break;
    case "E26":
      rotate(()=>plates(0,0),[-1.996,0,0],[0,0,PI/2],1.449);rotate(()=>inductor(0,0),[1.994,0,0],[0,0,PI/2],1.449);
      for(let k of sides)xy(-1.996,k*1.202,1.994,k*1.202,ink,.054);
      wave(-1.141,0,0,2.282,.608,1,orange);wave(-1.141,0,0,2.282,.608,1,blue,PI/2);break;
    case "E27":
      box(0,0,0,5.897,3.04,1.303,iron,.183);box(-.514,0,.676,4.327,2.482,.102,ink,.125);
      repeat(8,i=>xy(-2.298+i*.509,-1.169,-2.298+i*.509,1.169,"#365373",.01,.732));
      repeat(5,i=>xy(-2.611,-.927+i*.464,1.564,-.927+i*.464,"#365373",.012,.733));
      wave(-2.565,0,.773,4.108,.773,1.76,shine(aqua));wave(-2.565,0,.773,4.108,.657,1.76,shine(gold),-1.13);
      repeat(3,i=>rod([2.242,.847-i*.82,.64],[2.242,.847-i*.82,.948],.235,i?silver:orange));break;
    case "E28":
      for(let k of sides){let x=2.381*k;section(x,0,0,.539,iron);for(let j of sides)xy(x+.501*j,0,x,2.863,iron,.062);
      for(let y of [1.451,2.069,2.67])xy(x-.857,y,x+.857,y,ink,.063)}
      for(let j=0;j<3;j++)draw(t=>[-1.582+3.164*t,1.451+.601*j-.392*sin(t*PI),0],.041,copper);break;
    case "E29":
      rod([-2.913,0,0],[2.913,0,0],.752,glass(cyan,.212),.752,true);for(let k of sides)ring(2.913*k,0,0,.749,.068,copper,"x");
      repeat(15,i=>{let x=-2.401+(i*1.273)%4.876,y=.434*cos(i*2.042),z=.434*sin(i*2.042);ball(x,y,z,.109,blue);arrow([x-.06,y,z],[x-.471,y,z],blue,.038)});
      vec(-1.584,1.341,1.584,1.341,orange,.078);break;
    case "E30":
      eye=[3.167,7.83,10];repeat(4,j=>repeat(6,i=>{let x=-2.49+i,z=-1.502+j;ball(x,.104,z,.186,silver);if(i<5){
      if(i===2&&j===2)ring(x+.5,.194,z,.18,.051,orange);else ball(x+.5,.194,z,.142,blue);rail([x,.104,z],[x+1,.104,z],iron,.039)}
      if(j<3)rail([x,.104,z],[x,.104,z+1],iron,.039)}));
      vec(.642,1.052,-1.228,1.052,blue,.063,-1);vec(-.674,.843,1.348,.843,orange,.063,1.61);break;
    case "E31":
      graph();plot(t=>2.081*abs(sin(3*PI*t)),blue);
      plot(t=>{let x=3*t;return 2.081*Math.max(abs(sin(PI*x)),x<.5?0:exp(-.481*((x+.5)%1)))},orange,.162);break;
    case "E32":
      eye=[5.161,5.189,10];vec(-3.169,0,3.485,0,ink,.044);wave(-2.997,0,0,5.921,1.127,1.905,blue,0,.05);
      draw(t=>[-2.997+5.921*t,0,1.127*sin(tau*t*1.905)],.05,orange);
      repeat(24,j=>{let x=-2.997+.237*j,v=1.127*sin(tau*.237*j*1.905/5.921);if(abs(v)>.022){xy(x,0,x,v,blue,.019);rail([x,0,0],[x,0,v],orange,.019)}});break;
    case "E33":
      graph();repeat(3,i=>box(-1.718+1.701*i,.814,.177,.141,1.633,.203,i===1?orange:silver));
      plot(t=>2.389/sqrt(1+((t-.506)*18)**2),blue,.331,.06);break;
    case "E34":
      field(5,4.42);for(let k of sides)xy(-2.536,1.031*k,2.73,1.031*k,iron,.071);
      rotate(()=>plates(0,0),[-2.536,0,0],[0,0,PI/2],1.244);xy(.903,-1.362,.903,1.362,copper,.132);vec(1.171,0,2.778,0,teal,.079);break;
    case "A01":
      eye=[3.094,2.526,10];ball(0,0,0,1.474,glass(cyan,.128));
      for(let k of sides)repeat(3,i=>ring(0,0,k*(.917+.079*i),1.796,.048,copper,"z"));
      ring(.131,0,0,1.047,.044,shine(teal),"z");rod([-1.414,1.046,0],[-.66,1.046,0],.161,ink);xy(-.717,1.046,.13,1.046,shine(teal));ticks(-1.326,-2.094,2.811,21);break;
    case "A02":
      parallel(0,0,2.846,4.793);sign(0,0,.02,false,.193);vec(0,.241,0,1.278,blue,.069);vec(0,-.241,0,-1.278,orange,.069);
      for(let k of sides){vec(k*1.679,.91,k*1.679,-.913,teal,.046);ball(k*.988,k*.351,0,.086,gold)}
      rod([-2.823,1.968,0],[-1.215,1.968,0],.149,ink);xy(-1.215,1.968,-1.215,1.524,iron,.088);break;
    case "A03":
      eye=[2.318,1.965,10];ball(-.939,.227,0,1.231,glass(blue,.179)).scale.x=1.497;
      for(let k of sides)box(-.939+k*1.156,.227,0,.126,k<0?1.398:.77,.676,k<0?copper:iron);
      pulse(-3.118,1.428,0,1.276,purple,-.686);
      meter(2.093,.135,-.776,1.106);repeat(5,i=>ball(-1.823+.397*i,.227+.081*sin(i),0,.074,blue));break;
    case "A04":
      eye=[1.489,6.218,10];box(0,0,0,5.516,.194,3.452,ink);box(0,.472,0,5.514,.812,3.452,glass(cyan,.124));
      repeat(36,j=>ball(-2.39+.075*j,.211+.021*cos(j*18),1.225-.06*j,.068,shine(chalk)));
      draw(t=>[-2.299+4.732*t,.245+.029*sin(64*t),-.704+1.811*t+.331*sin(13*t)+.063*sin(117*t)],.026,shine(aqua),177);
      path([[.394,.3],[1.234,.345],[1.446,.307],[2.317,.399]],silver,.023,-1.215);break;
    case "A05":
      graph();plot(t=>2.431*exp(-3.09*t),silver,.042,.035);
      path([[-2.677,2.431],[-2.332,2.431],[-2.332,2.126],[-1.938,2.126],[-1.938,1.514],[-1.472,1.514],[-1.472,1.209],[-1.388,1.209],[-1.388,.906],[-.769,.906],[-.769,.604],[.388,.604],[.388,.302],[1.77,.302],[1.77,0],[2.639,0]],blue,.046,.177);
      atom(1.674,1.735,.324,.632);break;
    case "A06":
      eye=[-3.71,2.67,10];beam();rod([-2.46,0,0],[2.291,0,0],.484,glass(cyan,.14),1.366,true);
      for(let x of [-2.459,2.293])ring(x,0,0,x>0?1.366:.484,.058,silver,"x");
      xy(-1.89,0,2.207,0,shine(teal),.037);box(.635,0,0,.119,1.353,.229,iron);box(.635,.216,0,.122,.218,1.01,iron);break;
    case "A07":
      rod([.571,.024,0],[.571,2.124,0],1.029,glass(cyan,.193),1.029,true);section(.571,0,0,1.057,ink);section(.571,2.121,0,1.057,silver);
      xy(.571,1.281,.571,2.891,copper,.079);section(.571,2.877,0,.773,silver);
      for(let k of sides)rotate(()=>box(0,0,0,.077,1.14,.346,gold),[.571+k*.311,.936,0],[0,0,.572*k]);
      pulse(-2.881,3.418,0,2.48,purple,-.188);repeat(3,i=>ball(.298+.69*i,3.157+.191*i,0,.081,blue));break;
    case "A08":
      for(let j=0;j<3;j++){
        let x=(j-1)*1.704,c=[red,teal,blue][j];ball(x,1.633,0,.516,glass(c,.714));
        rod([x,.823,0],[x,1.637,0],.516,glass(c,.672));section(x,.772,0,.57,c);ball(x,1.298,0,.232,shine(c));
        for(let k of sides)xy(x+.203*k,.789,x+.203*k,k<0?-.351:-.056,silver,.063);
        for(let i of [-1,0,1])vec(x+.403*i,2.328-.129*abs(i),x+.746*i,2.811-.192*abs(i),c,.04)
      }break;
    case "A09":
      graph();plot(t=>{let v=(t-.127)/.232;return v<0?0:1.168*v*exp(1-v)},blue);
      for(let [x,h] of [[-.641,1.964],[-.102,2.523]])xy(x,1.058,x,h,orange,.051,.206);
      ball(-2.017,.019,.18,.101,blue);break;
    case "A10":
      eye=[-7.635,2.531,10];rod([-2.498,0,0],[2.478,0,0],.371,glass(cyan,.153),1.547,true);
      rod([-2.76,0,0],[-2.137,0,0],.365,iron);xy(-2.136,0,2.47,0,shine(teal));
      box(-.717,0,0,.063,.854,.828,ink);
      for(let r of [.611,1.035]){ring(2.445,0,0,r,.062,shine(teal),"x");rod([-.715,0,0],[2.446,0,0],.001,glass(teal,.162),r,true)}
      ring(2.485,0,0,1.538,.081,iron,"x");break;
    case "A11":
      eye=[-5.713,2.041,10];aperture(-.847);rod([-3.314,0,0],[-2.514,0,0],.191,ink);box(2.326,0,0,.133,3.065,2.174,ink);
      repeat(102,j=>ball(2.244,(j%7-3)*.423+.183*((j*.41421%1)-.5),1.952*(j*.61803%1-.5),.038,shine(cyan)));
      for(let k of sides)dash(curve(t=>[-2.51+1.564*t,.221*k*t,0],11),.024,blue);break;
    case "A12":
      box(-.176,0,0,.119,2.699,1.863,glass(gold,.415));rod([-3.22,0,0],[-2.433,0,0],.326,ink);
      repeat(4,i=>vec(-2.433,.134*i-.197,2.661,.173*i-.237,blue,.025,-.286));atom(-.151,.198,.154,.214);
      draw(t=>[-2.433+7.865*t-6.328*t*t,.112+1.819*t*t*t,.289],.046,orange);
      rod([2.611,0,0],[3.154,0,0],.567,iron);ring(2.605,0,0,.548,.051,ink,"x");break;
    case "A13":
      eye=[2.1,2.859,10];box(0,1.89,0,5.83,1.127,.126,ink);
      repeat(65,i=>box(-2.854+.0892*i,.417,0,.098,1.074,.13,"hsl("+(269-4.2*i)+",84%,53%)",.002));
      for(let [x,c] of [[-2.27,purple],[-1.92,blue],[-.996,cyan],[2.167,red]]){box(x,1.89,.099,.101,1.096,.068,shine(c));box(x,.415,.102,.102,1.074,.071,rubber)}break;
    case "A14":
      eye=[2.219,3.979,10];repeat(7,i=>repeat(5,j=>box((i-3)*.708,j*.626,0,.656,.576,.17,i===4&&j===3?orange:silver)));
      vec(.707,1.88,-.71,.629,orange,.082,.293);vec(.707,1.88,0,2.503,blue,.08,.293);atom(1.946,.76,.331,.479);break;
    case "A15":
      rod([-2.99,1.235,0],[.142,1.235,0],.437,iron);for(let x of [-2.879,-.063])ring(x,1.235,0,.435,.049,rubber,"x");
      meter(1.855,1.224,.373,1.14);xy(.138,1.231,.854,1.231,ink);
      xy(-2.961,-.553,2.819,-.553,iron,.034);for(let x of [-2.771,-2.566,-1.931,-.892,-.467,.22,.392,1.665,2.505])path([[x-.086,-.553],[x,.154],[x+.086,-.553]],blue,.034);break;
    case "A16":
      eye=[2.294,1.849,10];field(6,5.19);rod([-3.28,0,0],[-2.208,0,0],.241,ink);
      vec(-2.194,0,2.914,0,teal,.037);draw(t=>[-2.204+4.759*t,.932*t*t,0],.059,orange);
      draw(t=>[-2.204+3.717*t,-1.279*t*t,0],.052,blue);break;
    case "A17":
      graph();for(let j of [0,1,2])plot(t=>{let x=(t+.001)*(2.29+j*.591);return (.814+.818*j)*Math.expm1(4.965)*Math.pow(1/x,5)/Math.expm1(4.965/x)},[red,orange,blue][j],.223-j*.058);
      break;
    case "A18":
      graph();plot(t=>2.491*t**.632*(.636+.364*cos(4.211*t*tau+1.571)),blue,.129,.054);
      for(let x of [.149,1.406])dash(curve(t=>[x,.281+2.327*t,.185],19),.024,orange);vec(.149,2.231,1.406,2.231,orange,.05,.226);break;
    case "A19":
      for(let i=1;i<=6;i++)xy(-2.267,2.611-2.611/(i*i),2.212,2.611-2.611/(i*i),i===1?ink:blue,i<3?.055:.026);
      vec(-1.562,.078,-1.562,2.281,orange,.07);vec(.211,2.306,.211,1.998,teal,.043);pulse(.226,1.823,1.33,2.148,red,-.518);
      ball(-1.565,.016,0,.144,blue);break;
    case "A20":
      rod([-1.772,0,-.492],[-1.772,0,.091],1.203,wood);
      repeat(6,j=>ring(-1.772,0,.101,.147+.173*j,.021,j===4?gold:copper,"z"));
      path([[.022,1.247],[.022,-1.112],[2.916,-1.112]],iron);draw(t=>[.026+t*2.741,-1.112+2.286*exp(-3.1*t),0],.06,blue);
      ball(1.606,-.721,.049,.134,orange);break;
    case "A21":
      graph();plot(t=>2.412*exp(-4.2*t),blue);plot(t=>2.412*4.2/2.7*(exp(-1.5*t)-exp(-4.2*t)),orange,.203);
      atom(.794,1.941,.34,.403);atom(2.24,1.941,.34,.321);vec(1.228,1.941,1.853,1.941,orange,.051,.394);break;
    case "A22":
      eye=[1.769,2.793,10];sign(0,1.259,0,true,.341);sign(0,-1.259,0,false,.341);
      for(let k of sides){vec(0,.878*k,0,.166*k,k<0?blue:red,.06);wave(0,0,0,2.896*k,.293,4,teal,0,.049);vec(2.854*k,0,3.336*k,0,teal,.062)}
      ball(0,0,0,.177,shine(gold));break;
    default: throw Error("Missing CG apparatus "+code)
  }
  return {group,eye,space};
};
