// Scalable textbook figures. These small diagrams are drawn only as they approach
// the viewport. No simulator, WebGL context or animation starts in the catalog.
(() => {
  "use strict";
  const ink = "#26395b",
    blue = "#1658be",
    orange = "#ce5c18",
    red = "#dd3c42",
    soft = "#95a9c5",
    cyan = "#47b4e4",
    green = "#138976",
    pale = "#e1efff";
  const pi = Math.PI,
    turn = 2 * pi,
    { sin, cos, exp } = Math;
  function draw(canvas, id) {
    const g = canvas.getContext("2d");
    if (!g) return;
    canvas.width = 600;
    canvas.height = 300;
    g.scale(2, 2);
    g.lineJoin = g.lineCap = "round";
    function finish(color = ink, w = 1.7, fill, dash = []) {
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (w) {
        g.strokeStyle = color;
        g.lineWidth = w;
        g.setLineDash(dash);
        g.stroke();
        g.setLineDash([]);
      }
    }
    function path(pts, color, w, fill, dash) {
      g.beginPath();
      for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      finish(color, w, fill, dash);
    }
    const line = (x, y, X, Y, c, w, dash) => path([x, y, X, Y], c, w, null, dash);
    const dotted = (x, y, X, Y, color = soft) => line(x, y, X, Y, color, 1.45, [4, 4]);
    function box(x, y, w, h, fill = pale, c = ink, r = 2) {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      finish(c, c ? 1.45 : 0, fill);
    }
    function oval(x, y, rx, ry = rx, c = ink, w = 1.5, fill, dash, a = 0, b = turn) {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, a, b);
      finish(c, w, fill, dash);
    }
    function ball(x, y, r, c = blue) {
      oval(x, y, r, r, c, 1.2, c);
    }
    function arrow(x, y, X, Y, c = blue, w = 2.2) {
      const a = Math.atan2(Y - y, X - x),
        s = Math.min(Math.hypot(X - x, Y - y) * 0.4, 5 + w * 1.7);
      line(x, y, X - 0.7 * s * cos(a), Y - 0.7 * s * sin(a), c, w);
      path(
        [X, Y, X - s * cos(a - 0.43), Y - s * sin(a - 0.43), X - s * cos(a + 0.43), Y - s * sin(a + 0.43)],
        c,
        0,
        c,
      );
    }
    function label(text, x, y, c = ink, size = 19) {
      g.fillStyle = c;
      g.font = "italic 600 " + size + "px Georgia, 'Times New Roman', serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, x, y);
    }
    function curve(fn, c = blue, w = 2.35, dashes, n = 140) {
      const pts = [];
      for (let i = 0; i <= n; i++) pts.push(...fn(i / n));
      path(pts, c, w, null, dashes);
    }
    function axes(x = 38, y = 123, xLabel = "x", yLabel = "y", right = 268) {
      arrow(x, y, right, y, ink, 1.5);
      arrow(x, y, x, 14, ink, 1.5);
      label(xLabel, right + 10, y + 2, ink, 16);
      label(yLabel, x - 13, 16, ink, 16);
    }
    function track(y = 112, x = 18, X = 282) {
      for (let i = x + 8; i < X; i += 7) line(i, y + 1, i - 7, y + 9, "#b2c6df", 1.15);
      line(x, y, X, y, ink, 2);
    }
    function cart(x, y, c, tag, car = false) {
      const fill = c + "2b";
      if (car) {
        g.beginPath();
        g.moveTo(x - 46, y - 9);
        g.lineTo(x - 45, y - 25);
        g.lineTo(x - 29, y - 31);
        g.quadraticCurveTo(x - 13, y - 56, x + 19, y - 34);
        g.lineTo(x + 29, y - 27);
        g.quadraticCurveTo(x + 51, y - 25, x + 47, y - 8);
        g.closePath();
        finish(ink, 1.5, fill);
        path([x - 24, y - 30, x - 12, y - 39, x - 5, y - 39, x - 5, y - 30, x - 24, y - 30], ink, 1.2, pale);
        path([x - 1, y - 30, x - 1, y - 39, x + 9, y - 38, x + 21, y - 29, x - 1, y - 30], ink, 1.2, pale);
        line(x - 1, y - 25, x - 1, y - 15, c, 1.1);
        line(x + 38, y - 20, x + 44, y - 20, "white", 3);
      } else {
        box(x - 39, y - 44, 78, 33, fill, c, 3);
        label(tag, x, y - 28);
      }
      for (const X of [x - 26, x + 26]) {
        ball(X, y - 8, 8, ink);
        oval(X, y - 8, 3, 3, ink, 1, "#ecf3ff");
      }
    }
    function spring(x, y, X, Y, count = 9) {
      const dx = X - x,
        dy = Y - y,
        d = Math.hypot(dx, dy);
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(dy, dx));
      const pts = [0, 0, 7, 0];
      for (let i = 0; i < count * 2; i++) pts.push(8 + ((d - 16) * (i + 0.5)) / (count * 2), i % 2 ? 8 : -8);
      pts.push(d - 7, 0, d, 0);
      path(pts, ink, 1.9);
      g.restore();
    }
    function nucleus(x, y, r = 15) {
      for (let i = 0; i < 8; i++)
        ball(x + 0.69 * r * cos((i * pi) / 4), y + 0.69 * r * sin((i * pi) / 4), 0.45 * r, i % 3 ? blue : orange);
      ball(x, y, 0.55 * r, orange);
    }
    const wave = (x, X, y, a, n, c = blue, f = () => 1) =>
      curve((t) => [x + t * (X - x), y - a * sin(turn * n * t) * f(t)], c);
    const palette = ["#e8493f", "#f4911a", "#eabd16", "#1bb77b", "#1189d9", "#3253e5", "#8d47db"];
    function fieldGrid(x = 50, X = 239) {
      for (let a = x; a <= X; a += 32)
        for (let b = 27; b <= 125; b += 31) {
          line(a - 3, b - 3, a + 3, b + 3, soft, 1.4);
          line(a + 3, b - 3, a - 3, b + 3, soft, 1.4);
        }
    }
    if (id.startsWith("exp-")) {
      const code=id.slice(4).toUpperCase();
      // Each small figure has its own physical setup. Nothing runs or moves in the catalog.
      const rep=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
      const text=(s,x,y,col=ink,size=15)=>{
        g.fillStyle=col;g.textAlign="center";g.textBaseline="middle";
        g.font='bold '+size+'px system-ui,"Hiragino Sans",sans-serif';g.fillText(s,x,y)
      };
      const tag=(x,y,s,c=blue)=>{oval(x,y,10,10,c,1.8,"#fff");if(s==="⊙")ball(x,y,3,c);else if(s==="⊗"){line(x-6,y-6,x+6,y+6,c,2);line(x-6,y+6,x+6,y-6,c,2)}else text(s,x,y,c,14)};
      const wheel=(x,y,r,c=blue)=>{
        oval(x,y,r,r,c,2.2,pale);
        rep(6,i=>line(x,y,x+r*cos(i*pi/3),y+r*sin(i*pi/3),c,1.6));ball(x,y,3,ink)
      };
      const weights=(x,y,h=26)=>{box(x-15,y,30,h,"#ffddbe",orange,4);line(x-9,y+6,x+9,y+6,orange,1.8)};
      const beaker=(x,y,w,h,f=.66,col=cyan)=>{
        box(x,y+h*(1-f),w,h*f,col+"3d",null);line(x,y+h*(1-f),x+w,y+h*(1-f),col,2);
        path([x,y,x,y+h,x+w,y+h,x+w,y],ink,2.4);
        rep(4,j=>line(x,y+h-12-j*12,x+9,y+h-12-j*12,soft,1.3))
      };
      const sensor=(x,y,v,col=orange)=>{
        box(x-5,y,10,68,"white",ink,5);line(x,y+61,x,y+65-60*v,col,5);ball(x,y+62,7,col)
      };
      const meter=(x,y,a=0)=>{
        box(x-39,y-30,78,58,pale,ink,6);oval(x,y+13,31,31,ink,1.5,null,[],pi*1.18,pi*1.82);
        rep(7,i=>{const s=pi*(1.2+i*.1);line(x+26*cos(s),y+13+26*sin(s),x+30*cos(s),y+13+30*sin(s),ink,1.5)});
        line(x,y+15,x+32*sin(a),y+15-32*cos(a),red,2.5);ball(x,y+15,3,ink)
      };
      const condenser=(x,y,w=60)=>{
        line(x-w/2,y-7,x+w/2,y-7,orange,4);line(x-w/2,y+7,x+w/2,y+7,blue,4)
      };
      const wind=(x,y,n=7)=>rep(n,i=>oval(x+9*i,y,9,32,orange,2.2));
      const magnet=(x,y,reverse=false)=>{
        for(let j=0;j<2;j++){const n=!!j!==reverse;box(x+j*43,y,43,36,n?red:blue,null,0);text(n?"N":"S",x+j*43+21,y+18,"white",16)}
      };
      const strand=(x,y,n=7,col=blue)=>rep(n,j=>ball(x+25*j,y,6,col));
      const photon=(x,y,l=82,col=orange)=>{wave(x,x+l-11,y,8,4,col);arrow(x+l-12,y,x+l,y,col)};
      const prism=(x,y,w,h)=>path([x,y,x+w,y,x+w,y-h,x,y],blue,1.8,pale);
      switch(code){
        case "M01":
          box(22,31,221,23,"white",soft);rep(9,j=>ball(33+2.9*j*j,42,3.7));cart(201,128,blue,"");track(128);arrow(65,99,149,99,orange,3);break;
        case "M02":
          track(130);dotted(72,28,72,129);arrow(72,27,126,27);
          curve(t=>[72+166*t,28+92*t*t],soft,2,[4,3]);
          rep(5,i=>{const y=28+92*(i/4)**2;ball(72,y,5.2,orange);ball(72+i*41.5,y,5.2)});break;
        case "M03":
          box(94,21,110,111,pale,ink);line(150,1,150,21,ink,3);weights(150,49,57);box(110,106,80,17,"white",blue);line(124,114,168,114,green,4);arrow(235,110,235,39);label("a",252,69);break;
        case "M04":
          beaker(43,16,199,113,.74);line(139,10,139,64,ink);box(113,64,52,42,"#ffe5cb",orange);
          for(let x of [123,139,155]){arrow(x,49,x,63,blue,1.7);arrow(x,126,x,107,blue,2)}
          arrow(184,110,184,42,green,3);break;
        case "M05":
          axes(43,122,"t","F");for(let s of [0,1])curve(t=>[50+196*t,122-(s?96:42)*exp(-(((t-.5)/(s?.108:.247))**2))],s?orange:blue,2.8);break;
        case "M06":
          dotted(184,119,238,27);dotted(108,27,238,27);arrow(54,119,184,119);arrow(54,119,108,27);arrow(54,119,238,27,orange,3);label("F",164,58,orange);ball(54,119,4,ink);break;
        case "M07":
          cart(77,118,blue,"A");cart(220,118,orange,"B");track(118);spring(116,92,181,92,5);
          arrow(127,43,63,43,orange,3);arrow(171,43,235,43,blue,3);break;
        case "M08":
          track(113);box(99,58,86,54,pale,blue);spring(185,83,262,83,6);
          arrow(121,107,45,107,orange,3);arrow(157,41,246,41,blue);label("f",72,89,orange);break;
        case "M09":
          line(41,21,241,21,ink,3);rep(3,j=>{const x=75+j*68;spring(x,22,x,65+19*j,6);weights(x,65+19*j,13+8*j)});break;
        case "M10":
          track(92,20,219);cart(103,91,blue,"M");wheel(226,81,12);path([142,69,226,69,238,81,238,111],ink);weights(238,111);arrow(74,28,154,28,green);break;
        case "M11":
          dotted(142,14,142,138);ball(142,24,10);arrow(165,22,165,129,orange);
          for(let y of [52,111]){box(79,y-11,30,22,pale,blue);box(179,y-11,30,22,pale,blue);line(109,y,179,y,red,2)}
          label("g",230,80);break;
        case "M12":
          dotted(39,127,235,23);dotted(235,23,235,113);curve(t=>[39+196*t,127-104*t+70*t*t]);arrow(39,127,103,93);ball(235,23,8,orange);ball(235,93,9,orange);arrow(253,29,253,81,orange);break;
        case "M13":
          track(116);box(49,70,65,45,pale,blue);dotted(111,95,230,95);dotted(230,95,230,25);
          arrow(111,95,230,25,orange,3);arrow(128,123,230,123,green);label("F",176,38,orange);label("θ",151,86);break;
        case "M14":
          axes(38,122,"x","F");const P=t=>[38+210*t,110-78*t*t-18*sin(t*pi)];
          rep(17,i=>{const [x,y]=P((i+1)/19);line(x,121,x,y,cyan,7)});curve(P,blue);label("W",182,92);break;
        case "M15":
          track(119);box(63,83,152,36,pale,blue);box(109,43,67,40,"#ffdfbb",orange);arrow(155,72,100,72,orange);arrow(161,99,264,99);label("F",239,77);break;
        case "M16":
          dotted(146,26,146,130);ball(146,75,6,green);ball(45,75,14);ball(220,75,21,orange);arrow(113,75,67,75);arrow(169,75,192,75,orange);label("G",160,35,green);break;
        case "M17":
          line(58,20,195,20,ink,3);dotted(125,20,125,131);line(125,21,187,109);ball(187,109,13);oval(125,20,109,109,orange,2,null,[5,5],.92,2.2);label("T",212,67);break;
        case "M18":
          oval(123,79,56,56,soft,2);for(let a of [-1.4,-.42]){
            const x=123+56*cos(a),y=79+56*sin(a);line(123,79,x,y);ball(x,y,6);arrow(x,y,x-58*sin(a),y+58*cos(a),orange,3)
          }break;
        case "M19":
          oval(135,79,56,56,blue,1.9,null,[5,4]);line(135,79,135,23,ink,2.7);ball(135,24,10);arrow(147,24,213,24);arrow(158,41,158,91,orange);label("mg",185,85);break;
        case "M20":
          line(45,17,238,17,ink,3);wheel(191,43,21);wheel(110,97,30);line(80,17,80,97);line(140,97,170,43);line(212,43,212,99);line(191,17,191,26);weights(212,98);arrow(47,114,47,63);break;
        case "M21":
          track(125);prism(66,125,157,87);ball(140,68,13,orange);arrow(134,50,74,83,orange);arrow(190,98,268,98);break;
        case "M22":
          line(86,18,226,18,ink,3);line(135,18,135,99);box(113,90,44,37,pale,blue);arrow(25,109,103,109,orange,2.9);ball(51,109,6,orange);dotted(135,18,218,51);box(196,43,44,37,"#fff0db",orange);oval(135,18,92,92,soft,1.9,null,[4,3],.38,1.52);break;
        case "M23":
          track(131);line(61,25,61,123,soft);ball(61,25,8);curve(t=>[61+162*t,123-299*t*(1-t)],blue);ball(142,48,8,orange);dotted(143,48,143,130);label("h",167,82);break;
        case "M24":
          for(let x of [36,169]){beaker(x,35,87,93,.6);dotted(29,72,265,72)}
          box(54,64,49,39,"#d3f2ff",blue,4);arrow(132,88,160,88,orange);break;
        case "M25":
          line(48,18,239,18,ink,3);line(97,18,58,117);line(206,18,220,123);spring(78,66,213,69);ball(58,117,14,orange);ball(220,123,14);break;
        case "M26":
          track(126);wheel(121,78,47);arrow(121,78,245,78);arrow(115,120,45,120,orange);oval(121,78,30,30,green,2,null,[],3.1,5.7);arrow(143,59,152,72,green);break;
        case "M27":
          track(130);oval(126,80,49,49,blue,2,pale);oval(126,80,24,24,ink,2,"white");arrow(138,101,250,37,orange,3);ball(126,80,4,ink);break;
        case "M28":
          dotted(127,20,127,130);oval(127,34,78,18,green,1.8,null,[5,3]);line(127,130,187,24,ink,3);g.save();g.translate(164,68);g.rotate(.51);
          oval(0,0,50,16,blue,2,pale);ball(0,0,4,orange);g.restore();arrow(164,68,164,116,orange);break;
        case "M29":
          oval(146,75,31,31,blue,1.7);oval(146,75,65,65,soft,1.8);oval(129,75,48,Math.sqrt(65*31),orange,2.1,null,[],0,pi);ball(146,75,16,blue);ball(177,75,6,orange);arrow(177,75,177,124,orange);break;
        case "M30":
          prism(38,127,204,102);spring(43,112,113,77,7);g.save();g.translate(129,62);g.rotate(-.46);box(-21,-13,42,30,"#ffddb7",orange);g.restore();arrow(177,33,151,46,orange);break;
        case "T01":
          beaker(72,41,134,89,.7);weights(116,92);sensor(173,25,.68);dotted(116,21,116,82);arrow(116,31,116,81,orange);break;
        case "T02":
          axes(43,122,"Q","T");path([43,122,73,101,111,101,173,42,228,42,251,22],blue,3);dotted(44,101,110,101);dotted(44,42,173,42);text("0",28,101);text("100",24,42,orange);break;
        case "T03":
          for(let i=0;i<2;i++){
            const x=52+i*123;beaker(x,39,80,89,0);
            box(x,71,80,56,i?pale:"#ffe2c7",null);line(x,71,x+80,71,ink,6);
            arrow(x+40,20,x+40,65,i?blue:orange,i?2:4);
            rep(8,j=>ball(x+10+(j*23)%59,80+(j*29)%43,4,i?blue:orange))
          }break;
        case "T04":
          beaker(39,46,139,86,.78);wheel(109,30,18);wheel(212,30,15);
          path([109,12,211,15,227,28,227,77],ink);weights(227,75);arrow(259,64,259,119,orange);line(109,31,109,119,ink,3);
          for(let j of [86,110])oval(109,j,39,6,blue,2,pale);break;
        case "T05":
          axes(39,128,"t","T");for(let k of [-1,1])curve(t=>[39+211*t,79+k*47*exp(-4*t)],k===1?blue:orange,3);dotted(39,79,256,79);break;
        case "T06":
          box(33,83,107,41,"#d7e5ee",ink);box(158,83,107,41,"#efc8a0",orange);
          rep(4,j=>line(171,91+j*9,247,86+j*10,orange,1.1));
          for(let i=0;i<2;i++){box(69+i*125,24,39,58,"#ffd9c1",orange,16);arrow(88+i*125,49,88+i*125,i?94:118,blue,i?2:4)}break;
        case "T07":
          beaker(63,19,166,103,.86);oval(146,79,61,36,soft,1.8,null,[4,3]);arrow(84,89,94,59,orange,3);arrow(145,42,190,49,orange);arrow(207,67,200,98);arrow(156,115,109,109);box(66,126,72,10,"#ffb378",orange);break;
        case "T08":
          ball(148,33,24,orange);for(let j of [0,1]){const x=80+j*130;rep(3,i=>arrow(139+i*11,59,x+i*17-17,103,orange));box(x-45,110,90,14,j?"white":ink);if(j)arrow(227,104,262,62,blue)}break;
        case "T09":
          beaker(28,20,77,108,0);line(28,63,105,63,ink,7);arrow(67,17,67,56,orange,3);
          rep(10,j=>ball(38+(33*j)%59,77+(j*11)%42,4));axes(149,126,"V","p");curve(t=>[152+99*t,126-99/(1+6*t)],green);break;
        case "T10":
          box(53,25,177,100,pale,ink);rep(9,i=>{const x=71+(67*i)%142,y=40+(29*i)%68;ball(x,y,5);arrow(x,y,x+12*cos(4*i),y+12*sin(4*i),blue,1.7)});
          arrow(169,61,230,76,orange);arrow(230,76,165,99,orange);arrow(231,76,276,76,red,4);break;
        case "T11":
          rep(2,i=>{const x=42+i*122;beaker(x,25,91,86,0);box(x,65-24*i,91,46+24*i,"#ffdfbb",null);line(x,65-i*24,x+91,65-i*24,ink,6);arrow(x+45,141,x+45,115,orange,3);if(i)arrow(x+46,34,x+46,9,green);else line(x,59,x+91,59,blue,2);label(i?"Cₚ":"Cᵥ",x+46,88)});break;
        case "T12":
          box(26,34,102,86,pale,ink);dotted(78,34,78,120);rep(11,i=>ball(37+(31*i)%81,44+(23*i)%67,4));arrow(52,66,111,66,orange);
          beaker(174,22,91,98,.67);line(174,55,265,55,ink,6);arrow(218,51,218,13,green);dotted(174,91,265,91);break;
        case "T13":
          axes(45,126,"V","p");for(let c of [blue,orange]){
            const reverse=c===blue;path([79,48,reverse?214:79,reverse?48:103,214,103],c,2.9);
            arrow(124,reverse?48:103,169,reverse?48:103,c)
          }ball(79,48,5,ink);ball(214,103,5,ink);label("A",70,28);label("B",231,109);break;
        case "T14":
          box(73,10,137,20,"#ffd8b6",orange);box(73,120,137,20,pale,blue);wheel(142,75,19);arrow(142,30,142,55,orange,4);arrow(142,94,142,119,blue,3);arrow(167,74,241,74,green,4);label("W",221,54);label("Q₁",115,43);label("Q₂",115,105);break;
        case "T15":
          beaker(66,31,140,100,.62);rep(11,j=>oval(78+(39*j)%111,71+(11*j)%51,2.5+j%5,2.5+j%5,blue,1.5,"white"));rep(3,j=>arrow(91+44*j,18,91+44*j,61,orange));sensor(229,45,.9);break;
        case "T16":
          axes(41,124,"T","");curve(t=>[42+201*t,123-102*t**3],blue,2.8);dotted(41,78,234,78);ball(195,78,5,orange);dotted(195,78,195,124);text("露点",160,60,orange);break;
        case "T17":
          beaker(60,38,164,95,.6);rep(5,j=>{const x=77+25*j;arrow(x,73,x+12,29-10*(j%2),blue,1.7);ball(x+12,28-10*(j%2),4,blue)});sensor(205,48,.38);arrow(244,44,244,111,orange);break;
        case "T18":
          box(39,30,198,92,pale,ink);dotted(138,30,138,122);rep(24,j=>ball(49+(83*j)%174,42+(41*j)%68,4.5,j%3?blue:orange));arrow(161,17,112,17,green);break;
        case "T19":
          axes(47,124,"t","T");path([47,110,107,110,134,41,257,84],blue,2.6);dotted(108,27,108,124);dotted(108,32,136,41,orange);ball(108,32,5,orange);rep(6,j=>ball(134+23*j,41+8*j,4));break;
        case "T20":
          box(26,39,150,58,"#ffe0b9",orange);box(132,39,57,58,pale,blue);line(121,45,121,91,ink,9);line(175,42,175,94,ink,5);wheel(232,86,40);line(175,67,220,99,ink,4);ball(219,99,5,orange);arrow(60,131,60,102,orange,3);break;
        case "W01":
          for(let j of [0,1]){const y=40+72*j;arrow(21,y,259,y,ink,1.3);wave(26,243,y,25,2,j?orange:blue);label(j?"t":"x",271,y)}dotted(97,11,97,139);ball(97,60,4,blue);break;
        case "W02":
          line(27,76,271,76,soft);
          for(let j of [-1,1]){const x=149+j*56;curve(t=>[31+234*t,76+j*43*exp(-(((31+234*t-x)/25)**2))],j<0?blue:orange,2.7);arrow(x,76+j*54,x-48*j,76+j*54,j<0?blue:orange)}break;
        case "W03":
          box(26,24,224,108,pale,soft);for(let j of [0,1])box(113,j?91:25,10,41,ink);
          rep(4,j=>line(37+20*j,29,37+20*j,126,blue,1.8));
          rep(6,j=>oval(122,78,15+j*20,11+j*14,blue,1.9,null,[],-1,1));break;
        case "W04":
          path([227,50,42,50,42,109,227,109],ink,3);line(43,80,245,80,soft);
          for(let j of [-1,1])curve(t=>[42+198*t,80+j*25*sin(t*pi/2)],j<0?blue:orange);dotted(240,31,240,118);label("L",140,130);break;
        case "W05":
          track(130);dotted(30,79,264,79);oval(139,79,12,49,blue,1.65,pale);arrow(58,79,58,45,orange,3);
          path([58,45,139,45,220,113],orange,2);line(58,45,220,113,green);arrow(220,79,220,113,blue,3);line(224,31,224,130,ink,3);break;
        case "W06":
          rep(33,j=>ball(33+6.9*j+12*cos(j*pi/8),48,3.4,j===12?orange:blue));line(30,105,266,105,ink,1.4);
          curve(t=>[33+220.8*t,105-25*cos(turn*2*t)]);dotted(115.8,50,115.8,130);ball(115.8,105,4,orange);break;
        case "W07":
          line(25,69,237,69,soft);wave(29,231,69,36,1.5);wave(29,231,69,-36,1.5,orange);
          wheel(232,83,14);line(246,83,246,112);weights(246,112);rep(4,j=>ball(29+67.4*j,69,4.2,ink));break;
        case "W08":
          wave(22,131,39,22,1,blue);wave(22,131,108,21,2,orange);text("+",76,73);
          arrow(135,74,166,74,ink);curve(t=>[174+93*t,73-33*sin(turn*t)-17*sin(2*turn*t)],green,3);break;
        case "W09":
          for(let j=0;j<2;j++){const y=44+63*j;box(31,y-21,27,42,soft,ink,13);line(45,y+21,45,y+32);line(73,y,258,y,soft);curve(t=>[73+185*t,y-23*sin(36*t)*exp(-(((t-.27-j*.37)/.19)**2))],j?blue:orange)}
          dotted(123,22,123,132);dotted(191,22,191,132);label("Δt",157,77);break;
        case "W10":
          line(16,77,62,77);line(224,77,264,77);path([57,76,57,29,228,29,228,76],blue,9);path([57,76,57,119,228,119,228,76],cyan,9);path([87,118,87,130,198,130,198,118],orange,10);arrow(143,75,143,114,orange);break;
        case "W11":
          for(let y of [46,108]){ball(53,y,9,blue);rep(5,j=>oval(53,y,36+j*32,36+j*25,soft,1.5,null,[],-.35,.35));dotted(53,y,223,59,orange)}
          box(215,42,18,31,ink,ink,8);arrow(244,42,244,121,green);break;
        case "W12":
          line(161,16,161,132,blue,5);arrow(71,97,71,48,ink,3);dotted(251,97,251,48);
          for(let j of [0,1]){const h=68+20*j;path([71,48,161,h,71,h+h-48],orange,2);dotted(161,h,251,48,orange)}break;
        case "W13":
          box(20,60,249,78,pale,null);line(20,60,269,60,blue,2);ball(92,122,8,orange);dotted(92,122,92,24);
          for(let k of [0,1]){const x=135+52*k;path([92,122,x,60,x+1.21*(x-92),16],blue,2.2);dotted(92,96,x,60,orange)}
          oval(92,96,6,6,orange,1.4,"white");break;
        case "W14":
          line(25,87,273,87,soft);path([144,32,169,32,161,84,169,137,144,137,152,84,144,32],blue,2,pale);
          arrow(42,87,42,51,orange);line(42,51,263,120,green);path([42,51,156,51,237,17],orange,2.1);dotted(156,51,70,87,orange);arrow(107,87,107,71);break;
        case "W15":
          oval(185,76,68,54,blue,2,pale);oval(129,76,10,34,blue,1.6,"white");oval(80,76,6,47,green,1.9,"white");for(let j of [-1,1])path([24,76+j*18,80,76+j*18,131,76+j*28,253,76],orange,2);break;
        case "W16":
          for(let y of [25,71,111])line(85,y-17,85,y+20,ink,6);
          for(let y of [49,96]){ball(86,y,4,blue);line(86,y,232,36,orange,2);line(86,y,232,81,blue,1.7)}
          rep(6,j=>box(230,14+j*22,20,8,blue,null));break;
        case "W17":
          rep(11,j=>line(112,26+9*j,116,26+9*j,ink,3));rep(3,i=>arrow(24,44+i*29,101,44+i*29,ink,1.8));
          for(let j of [-1,1])palette.forEach((c,i)=>line(117,71,242,71+j*(59-5*i),c,3));line(117,71,242,71,ink);break;
        case "W18":
          box(44,41,216,66,pale,blue,9);box(44,56,216,36,"white",cyan);path([19,103,45,74,74,56,132,92,190,56,248,92,268,80],orange,3);break;
        case "W19":
          oval(149,76,11,53,blue,1.7,pale);box(136,76,26,54,ink);line(31,76,255,76,soft);arrow(51,76,51,39,orange);arrow(247,76,247,113,blue);
          rep(3,j=>path([51,39,149,34+j*15,247,113],green,1.6));break;
        case "W20":
          rep(6,i=>oval(74+i*22,77,74-i*11,63-9*i,blue,1.5));ball(189,77,9,orange);arrow(196,77,243,77,orange);
          tag(205,122,"耳",ink);break;
        case "W21":
          box(232,20,17,114,pale,ink);ball(47,64,11);rep(4,j=>oval(51,64,26+j*22,20+j*22,blue,1.5,null,[],-.34,.34));arrow(147,58,229,58);arrow(229,102,53,102,orange);label("Δt",144,119);break;
        case "W22":
          dotted(18,75,273,75);oval(74,75,11,56,blue,1.6,pale);oval(227,75,7,36,blue,1.6,pale);for(let i of [-1,1])path([19,75+i*46,74,75+i*46,178,75,227,75-i*22,265,75-i*22],orange,2);break;
        case "W23":
          for(let j=0;j<3;j++){const x=62+80*j;oval(x,76,31,51,blue,2,pale);const a=j*pi/4;rep(3,k=>line(x-20*cos(a)-6*sin(a)*(k-1),76-37*sin(a)+7*cos(a)*(k-1),x+20*cos(a)-6*sin(a)*(k-1),76+37*sin(a)+7*cos(a)*(k-1),blue,2))}break;
        case "W24":
          oval(204,53,46,46,cyan,2,pale);line(34,13.4,180.6,13.4,ink,2);path([180.6,13.4,247,36.5,213.2,98.1],orange,2.5);palette.forEach((c,i)=>line(213.2,98.1,157,147-i*3.3,c,2.35));break;
        case "W25":
          box(126,13,46,10,soft,ink);box(231,50,11,46,soft,ink);line(125,100,171,54,blue,6);line(38,75,230,75,orange,2.8);line(149,23,149,123,orange,2.8);
          rep(3,j=>oval(149,124,31-9*j,13-4*j,blue,2.4));break;
        case "W26":
          rep(6,j=>oval(138,76,24*Math.sqrt(j+1),24*Math.sqrt(j+1),blue,3));ball(138,76,8,ink);dotted(138,76,219,76,orange);label("r",215,60,orange);break;
        case "W27":
          box(41,18,196,114,pale,ink);rep(6,j=>{const x=74+65*(j%3),y=47+56*Math.floor(j/3);oval(x,y,26,22,j%2?blue:orange,1.6,j%2?pale:"#ffe0bc");text(j%2?"−":"+",x,y,j%2?blue:orange,23)});
          line(41,75,237,75);line(106,18,106,132);line(172,18,172,132);break;
        case "W28":
          rep(5,i=>oval(206-i*29,73,12+i*13,12+i*13,soft,1.8));path([58,9,233,73,58,137],orange,2.4);arrow(233,73,272,73,blue,3);ball(233,73,7,orange);break;
        case "E01":
          box(28,12,242,125,"#f5faff",soft);for(let k of [-1,1]){rep(3,i=>oval(150+k*(82-i*4),75,16+i*14,20+i*19,blue,1.7));tag(150+k*80,75,k>0?"−":"+",k>0?blue:orange)}
          dotted(150,14,150,136,blue);arrow(84,75,215,75,orange);break;
        case "E02":
          path([67,68,67,25,129,25],ink);path([171,25,231,25,231,68],ink);path([67,82,67,123,231,123,231,82],ink);
          condenser(67,75,78);condenser(231,75);ball(129,25,3,ink);ball(171,25,3,ink);line(129,25,168,11,ink,3);arrow(104,49,192,49,green);label("C₁",67,49);label("C₂",232,49);break;
        case "E03":
          axes(83,108,"V","I");line(36,132,252,22,soft,2.3);curve(t=>[32+220*t,108-34*Math.asinh((220*t-51)/38)]);curve(t=>[32+196*t,108-92*exp((t-1)*17)],orange,3);break;
        case "E04":
          magnet(12,56);arrow(57,37,119,37,green,3);wind(123,74,6);path([123,106,123,125,229,125,229,103],ink);path([168,43,168,21,251,21,251,44],ink);meter(244,74,-.57);break;
        case "E05":
          box(28,18,43,114,red,null);box(229,18,43,114,blue,null);text("N",50,75,"white",22);text("S",251,75,"white",22);
          rep(3,j=>arrow(77,36+j*38,222,36+j*38,soft,1.6));line(101,76,199,76,orange,5);tag(101,76,"⊙",orange);tag(199,76,"⊗",orange);arrow(101,63,101,10,green,3);arrow(199,88,199,140,green,3);oval(150,75,18,18,ink,4,"#fff",[49,8]);break;
        case "E06":
          path([41,32,259,32,259,120,41,120,41,32],ink,2);line(150,32,150,120);for(let x of [95,205])box(x-21,23,42,18,pale,blue);box(141,54,18,43,pale,blue);
          for(let x of [41,259]){box(x-6,68,12,14,"#fff",null);line(x-15,68,x+15,68,ink,2);line(x-8,81,x+8,81,ink,4)}arrow(119,99,119,55,orange,3);arrow(181,55,181,99,blue,3);break;
        case "E07":
          box(40,18,194,34,"#ffe3c3",orange,14);box(66,98,196,33,pale,blue,3);
          rep(5,j=>{text("+",60+j*38,34,orange,19);text("−",86+j*38,113,blue,20)});rep(3,j=>arrow(96+j*48,57,112+j*48,90,blue,2));arrow(242,34,281,34,green);break;
        case "E08":
          box(8,55,85,37,pale,blue,13);rep(3,i=>text("−",25+24*i,74,blue,20));for(let j of [0,1]){oval(147+90*j,74,45,45,ink,1.6,pale);
          rep(3,i=>{let a=(i-1)*.79;text(j?"−":"+",147+90*j+(j?1:-1)*31*cos(a),74+31*sin(a),j?blue:orange,22)})}arrow(159,17,229,17,blue);break;
        case "E09":
          oval(66,79,47,47,blue,2,pale);rep(8,j=>text("+",66+35*cos(j*pi/4),79+35*sin(j*pi/4),orange,18));axes(150,121,"r","E");dotted(194,32,194,121);
          line(150,121,194,121,blue,3);line(150,121,194,30,orange,2.7);curve(t=>[194+69*t,121-91/(1+69*t/44)**2],blue,2.8);break;
        case "E10":
          oval(150,75,58,58,ink,2,pale);oval(150,75,37,37,blue,2,"white");tag(150,75,"+",orange);
          rep(8,j=>{let a=j*pi/4;text("−",150+29*cos(a),75+29*sin(a),blue,17);text("+",150+66*cos(a),75+66*sin(a),orange,16)});
          arrow(224,75,279,75,orange);arrow(76,75,21,75,orange);break;
        case "E11":
          rep(7,j=>curve(t=>[16+225*t+j*7,64+j*7-50*exp(-(((t-.26)/.16)**2))+36*exp(-(((t-.73)/.17)**2))],j===3?ink:soft,1.6));
          arrow(107,43,168,106,orange,3);label("E",175,73,orange);break;
        case "E12":
          for(let j of [0,1]){let y=24+j*100;box(74,y-5,112,10,j?blue:orange,null);rep(4,i=>text(j?"−":"+",87+i*29,y,"white",14))}
          line(17,91,74,91,blue,3);curve(t=>[74+112*t,91-28*t*t],blue,3);arrow(186,63,272,20,blue,3);tag(46,91,"−");dotted(74,91,273,91);break;
        case "E13":
          box(136,49,139,52,"#97decd",green);for(let y of [41,109])line(38,y,203,y,y===41?orange:blue,7);rep(3,i=>arrow(57+30*i,47,57+i*30,103,soft,1.8));arrow(256,74,178,74,green,3);break;
        case "E14":
          box(62,51,179,28,soft,ink);for(let y of [19,126])line(53,y,249,y,y===19?orange:blue,6);rep(6,i=>{let x=74+31*i;arrow(x,23,x,49,blue,1.6);arrow(x,81,x,122,blue,1.6)});text("E = 0",151,65,"white",17);break;
        case "E15":
          rep(2,i=>{let y=45+62*i,r=11+i*10,X=263-i*80;box(43,y-r,X-43,2*r,pale,ink);oval(43,y,r*.5,r,ink,1.5,soft);oval(X,y,r*.5,r,ink,1.4,pale)});
          dotted(43,20,264,20);label("L",148,15);arrow(199,105,251,105,orange);break;
        case "E16":
          rep(2,i=>{let x=39+i*125;beaker(x,22,98,109);sensor(x+21,26,.41+.48*i);path([x+38,22,x+38,109,x+81,109,x+81,22],ink,1.7);spring(x+38,109,x+81,109,5);rep(3+i*4,j=>ball(x+51+j%3*10,97-j*5,2.8,orange))});break;
        case "E17":
          path([17,51,276,51],ink,2);path([110,51,110,111,239,111,239,51],ink,2);box(142,40,62,22,pale,blue);
          for(const [x,y,s] of [[61,51,"A"],[174,111,"V"]]){oval(x,y,22,22,ink,1.9,"white");text(s,x,y,ink,20)}ball(110,51,4,ink);ball(239,51,4,ink);arrow(127,23,222,23,orange);break;
        case "E18":
          axes(54,124,"I","V");line(54,29,259,109,blue,2.7);rep(6,i=>ball(80+29*i,39+11.32*i,4,orange));path([80,39,221,39,221,94],soft,1.6,null,[5,4]);label("−r",167,54,orange);break;
        case "E19":
          path([35,116,35,29,264,29,264,116],ink,2);line(34,116,265,116,orange,5);box(62,19,51,20,pale,blue);box(184,19,51,20,pale,blue);
          path([150,29,150,81,173,81],ink,2);arrow(173,81,173,115,ink);oval(150,63,17,17,ink,1.8,"white");text("G",150,63);rep(24,i=>line(35+i*10,126,35+i*10,131+(i%5===0?5:0),ink,1.3));break;
        case "E20":
          line(21,32,274,32,orange,5);rep(26,j=>line(22+10*j,22,22+10*j,j%5===0?11:16,ink,1.5));path([30,32,30,116,193,116],ink,2);arrow(193,116,193,35,ink);box(62,111,8,10,"white",null);line(61,95,61,134,blue,2);line(71,106,71,126,ink,4);meter(127,105);dotted(238,33,238,116);arrow(204,73,237,73,green);break;
        case "E21":
          tag(150,75,"⊙",orange);rep(2,i=>oval(150,75,39+21*i,39+21*i,soft,1.6));rep(8,i=>{let a=i*pi/4,x=150+59*cos(a),y=75+59*sin(a);arrow(x-10*sin(a),y+10*cos(a),x+10*sin(a),y-10*cos(a),blue,2.8)});arrow(246,111,246,35,green,2.8);break;
        case "E22":
          box(60,74,177,39,pale,ink);box(48,113,200,17,soft,ink);box(117,116,64,11,ink,null);fieldGrid(99,213);arrow(20,58,270,58,orange,4);arrow(150,58,150,10,green,3);arrow(150,79,150,111,red,3);break;
        case "E23":
          box(104,74,99,54,pale,blue);fieldGrid(105,206);line(148,18,84,87,ink,4);box(52,79,64,53,"#f7af72",orange);
          rep(4,j=>line(62+j*15,104,62+j*15,133,"#f7faff",5));ball(148,18,5,ink);arrow(85,55,131,73,green,3);break;
        case "E24":
          box(125,12,155,124,pale,soft);fieldGrid(148,268);path([43,43,175,43,175,108,43,108,43,43],orange,4);arrow(53,25,106,25,green,3);arrow(114,43,76,43,blue,3);break;
        case "E25":
          box(48,64,210,22,soft,ink);wind(60,75,7);wind(176,75,9);arrow(52,24,119,24,orange,2.6);arrow(256,24,175,24,blue,2.6);label("I₁",83,127);label("I₂",216,127);break;
        case "E26":
          path([55,67,55,24,236,24,236,41],ink,2);path([55,81,55,124,236,124,236,109],ink,2);condenser(55,74,48);rep(6,j=>oval(236,44+12*j,24,8,orange,2.1));arrow(93,24,180,24,green);wave(87,192,75,17,1.25);curve(t=>[87+105*t,75-17*cos(2.5*pi*t)],orange);break;
        case "E27":
          box(34,12,232,126,pale,ink,7);rep(10,i=>line(51+i*22,16,51+i*22,134,"#bed1e9",1));rep(5,i=>line(37,31+i*22,263,31+i*22,"#bed1e9",1));
          wave(39,261,75,41,1.7);curve(t=>[39+222*t,75-37*sin(t*turn*1.7-1.12)],orange);for(let x of [72,95])dotted(x,16,x,133,ink);break;
        case "E28":
          for(let x of [56,244]){path([x-26,131,x,20,x+26,131],ink,3);rep(3,j=>line(x-32,38+23*j,x+32,38+23*j,ink,3))}
          rep(3,j=>curve(t=>[86+128*t,38+23*j+21*sin(t*pi)],orange,2.1));break;
        case "E29":
          box(21,43,255,66,pale,blue,23);rep(9,j=>{ball(51+25*j,63+25*(j%2),5);arrow(49+25*j,63+25*(j%2),34+25*j,63+25*(j%2),blue,1.8)});arrow(75,22,227,22,orange,3);label("I",241,23,orange);arrow(173,127,104,127);break;
        case "E30":
          rep(3,i=>rep(7,j=>{let x=43+36*j,y=53+i*31;ball(x,y,7,soft);if(j<6){if(i===1&&j===2)oval(x+18,y,7,7,orange,2);else ball(x+18,y,4,blue)}}));arrow(163,17,113,17,blue,3);arrow(111,135,167,135,orange,3);break;
        case "E31":
          axes(31,126,"t","V");curve(t=>[31+228*t,126-95*Math.abs(sin(3*pi*t))],soft,2.1);
          curve(t=>{let x=t*3;return [31+228*t,126-95*Math.max(Math.abs(sin(pi*x)),x<.5?0:exp(-.52*((x+.5)%1)))]},orange,2.8);break;
        case "E32":
          arrow(24,76,282,76,ink,2);curve(t=>[36+218*t,76-51*sin(turn*1.75*t)],blue,2.4);curve(t=>[36+218*t+21*sin(turn*1.75*t),76+28*sin(turn*1.75*t)],orange,2.4);
          rep(15,i=>{let x=36+12*i,s=sin(turn*1.75*(x-36)/218);line(x,76,x,76-51*s,blue,1);line(x,76,x+21*s,76+28*s,orange,1)});break;
        case "E33":
          axes(34,123,"f","I");rep(3,j=>line(82+64*j,123,82+64*j,48+j*6,j===1?orange:soft,5));curve(t=>[34+225*t,123-99/Math.sqrt(1+((t-.5)*20)**2)],blue,2.5);break;
        case "E34":
          fieldGrid(109,251);path([269,36,57,36,57,68],ink,3);path([269,112,57,112,57,82],ink,3);condenser(57,75);line(185,28,185,120,orange,7);arrow(199,73,264,73,green,3);break;
        case "A01":
          fieldGrid(29,276);oval(147,75,54,54,blue,3);arrow(87,21,147,21,blue,2.6);box(27,11,60,21,soft,ink);dotted(147,75,201,75,orange);label("r",175,59,orange);ball(147,75,3,orange);break;
        case "A02":
          for(let y of [22,128])line(43,y,250,y,y===22?orange:blue,7);ball(146,74,10,blue);text("−",146,74,"white");rep(4,i=>arrow(67+51*i,37,67+51*i,111,soft,1.7));arrow(146,65,146,30,blue,3);arrow(146,83,146,118,orange,3);break;
        case "A03":
          axes(42,121,"f","V");line(89,121,248,26,blue,2.6);rep(6,i=>ball(106+25*i,111-15*i,4.5,palette[i]));dotted(131,96,206,96);dotted(206,96,206,51);label("h/e",167,45);break;
        case "A04":
          box(34,15,232,119,ink,ink,17);path([65,109,146,57],pale,5);curve(t=>[58+t*189,41+t*68+sin(t*18)*12+sin(t*82)*2],cyan,1.5);
          rep(22,j=>ball(65+3.9*j,109-2.5*j+2*sin(j*12),2.2,"white"));path([165,108,190,84,199,75,205,57,232,33],pale,1.6);break;
        case "A05":
          axes(38,120,"t","N");curve(t=>[38+t*221,120-102*exp(-3*t)],soft,2.2);path([38,18,53,18,53,30,65,30,65,57,87,57,87,70,89,70,89,82,102,82,102,95,128,95,128,108,215,108,215,120,257,120],blue,2.5);dotted(38,69,89,69,orange);dotted(89,69,89,120,orange);break;
        case "A06":
          box(29,26,236,99,pale,blue,48);line(63,49,63,104,ink,6);box(225,43,12,65,"#8bdfc9",green);
          line(66,76,226,76,soft,1.5,[4,3]);curve(t=>[66+t*159,76-25*t*t],blue,2.6);ball(224,51,5,green);text("−",47,75,ink,22);arrow(102,94,181,94,blue);break;
        case "A07":
          box(126,53,119,82,pale,ink,10);line(185,29,185,87,ink,5);line(142,29,227,29,ink,7);path([157,122,185,85,213,122],orange,5);photon(35,26,99,palette[6]);rep(3,j=>{ball(191+30*j,14+j*8,3.8,blue);arrow(201+29*j,13+j*8,218+29*j,8+j*8,blue,1.7)});break;
        case "A08":
          rep(3,j=>{let x=61+86*j,c=palette[j*2.5|0];box(x-23,46,46,52,c+"47",c,18);box(x-26,90,52,9,c,c);line(x-10,100,x-10,135,ink,3);line(x+10,100,x+10,123,ink,3);rep(3,k=>{let a=(k-1)*.68;arrow(x+31*sin(a),65-31*cos(a),x+52*sin(a),65-52*cos(a),c,2)})});break;
        case "A09":
          axes(36,125,"λ","I");curve(t=>[69+189*t,125-45*t/.23*exp(1-t/.23)],blue,2);rep(2,i=>{let x=129+22*i;line(x,89+i*4,x,32-i*15,orange,3.4)});ball(69,125,3.6,blue);label("λ₀",68,140);break;
        case "A10":
          box(25,59,65,32,soft,ink);line(90,75,232,75,blue,2);line(132,45,132,105,ink,5);path([230,22,132,75,230,128],orange,1.9);oval(230,75,29,63,ink,1.6,pale);for(let f of [.46,.84])oval(230,75,29*f,63*f,blue,3);ball(230,75,3,blue);break;
        case "A11":
          ball(30,75,6,blue);for(let [y,h] of [[16,35],[62,26],[99,35]])box(83,y,7,h,ink,null);
          for(let y of [56,94]){dotted(30,75,87,y);dotted(87,y,206,75)}
          box(206,12,67,126,pale,blue);rep(215,j=>{let u=(.4389+j*.61803399)%1,v=(.527+j*.41421356)%1;ball(239+(u-.5)*57,75+((j%7)-3)*17+(v-.5)*7,1.45,blue)});break;
        case "A12":
          box(133,14,9,122,"#ffca60",orange);rep(5,j=>arrow(19,30+j*24,278,30+j*24,blue,1.6));path([19,89,126,89,135,83,135,74],orange,2.6);arrow(135,74,65,16,orange,2.6);nucleus(139,90,8);break;
        case "A13":
          box(34,27,232,34,ink,ink);rep(112,j=>line(35+j*2.06,87,35+j*2.06,120,"hsl("+(265-265*j/111)+" 78% 50%)",2.4));
          for(let [x,c] of [[58,6],[72,5],[108,4],[229,0]]){line(x,27,x,61,palette[c],4);line(x,87,x,120,ink,4);dotted(x,64,x,85,ink)}break;
        case "A14":
          rep(8,j=>rep(5,k=>box(50+25*j,15+k*24,23,22,j===4&&k===1?orange:pale,soft)));
          arrow(162,50,112,99,orange,3);arrow(162,50,137,25,blue,3);label("α",94,92,orange);label("β",174,22,blue);line(181,16,187,16,blue,1.7);break;
        case "A15":
          box(26,27,163,37,pale,ink,16);line(45,45,211,45,ink,2);meter(238,44,.57);line(22,126,279,126,ink,1.7);
          for(let x of [37,48,82,118,125,159,195,231,239,270])path([x-4,126,x,88,x+4,126],blue,2);break;
        case "A16":
          fieldGrid(89,250);line(23,74,91,74,ink,3);curve(t=>[91+180*t,74-41*t*t],orange,2.7);curve(t=>[91+119*t,74+57*t*t],blue,2.7);dotted(90,74,278,74,green);
          label("α",267,22,orange);label("β",222,127,blue);line(228,121,235,121,blue,1.7);label("γ",272,61,green);break;
        case "A17":
          axes(35,125,"λ","I");for(let i of [0,1,2])curve(t=>{let x=(t+.0001)*(2.2+i*.65);return [35+225*t,125-(25+35*i)*Math.pow(1/x,5)*Math.expm1(4.965)/Math.expm1(4.965/x)]},[orange,green,blue][i],2.5);break;
        case "A18":
          axes(34,122,"V","I");curve(t=>[34+230*t,122-99*t**.63*(.61+.39*Math.cos(t*turn*4.23+pi/2))],blue,2.4);for(let x of [156,210])dotted(x,21,x,113);arrow(159,28,206,28,orange);arrow(206,28,159,28,orange);break;
        case "A19":
          for(let j=1;j<=7;j++){let y=18+110/(j*j);line(52,y,223,y,j===1?ink:blue,j<4?2.6:1.3)}arrow(99,127,99,29,orange,3);arrow(154,30,154,45,blue,2.3);photon(167,67,93,red);label("n",36,30);break;
        case "A20":
          rep(6,i=>oval(78,77,7+8*i,4+9*i,i===4?orange:soft,1.8));arrow(136,76,163,76,ink);
          curve(t=>[176+96*t,119-94*exp(-3*t)],blue,2.5);path([176,23,176,119,274,119],ink,1.7);dotted(176,95,220,95,orange);dotted(220,95,220,119,orange);ball(220,95,4,orange);break;
        case "A21":
          axes(35,124,"t","N");curve(t=>[35+222*t,124-101*exp(-4.2*t)],blue,2.6);curve(t=>[35+222*t,124-101*4.2/2.7*(exp(-1.5*t)-exp(-4.2*t))],orange,2.6);dotted(120,68,120,124);ball(120,67,4,orange);break;
        case "A22":
          tag(151,25,"+",orange);tag(151,126,"−",blue);arrow(151,40,151,63,orange,2.6);arrow(151,112,151,87,blue,2.6);wave(23,150,75,10,6,green);arrow(24,75,10,75,green);wave(151,278,75,10,6,green);arrow(277,75,291,75,green);ball(151,75,6,ink);break;
        default: throw new Error("Missing experiment preview: "+code)
      }
      return;
    }
    switch (id) {
      case "momentum":
      case "relative-velocity": {
        const car = id === "relative-velocity";
        if (car) {
          box(8, 111, 284, 23, "#e1e8f0", null);
          for (let i = 18; i < 270; i += 54) line(i, 122, i + 29, 122, "white", 3);
          line(9, 111, 291, 111, ink);
        } else track();
        cart(77, 111, blue, "m₁", car);
        cart(218, 111, car ? red : orange, "m₂", car);
        arrow(49, 44, 105, 44);
        arrow(197, 44, 238, 44, car ? red : orange);
        label("v₁", 77, 29);
        label("v₂", 217, 29);
        break;
      }
      case "restitution": {
        axes(38, 123, "x", "");
        let x = 54;
        curve((t) => [x + 33 * t, 23 + 100 * t * t], blue, 2, [4, 4]);
        ball(x, 23, 9);
        for (const [i, h] of [100, 50, 25, 12.5].entries()) {
          dotted(38, 123 - h, x, 123 - h);
          if (i < 3) label("h" + "₀₁₂₃"[i], 20, 124 - h, ink, 14);
          if (i > 0) ball(x, 123 - h, 5);
          const a = Math.sqrt(h) * 3.3;
          x += a;
          if (i < 3) {
            ball(x, 122, 3.6);
            const b = a / Math.SQRT2;
            curve((t) => [x + 2 * b * t, 123 - 2 * h * t * (1 - t)], blue, 2, [4, 4]);
            x += b;
          }
        }
        break;
      }
      case "uniform-circular-motion":
        oval(141, 79, 58, 58, "#788da9", 1.65, null, [4, 4]);
        line(141, 79, 187.4, 44.2);
        arrow(187, 44, 163, 12, red);
        label("v", 189, 16, red);
        label("r", 155, 51);
        label("O", 134, 96);
        ball(141, 79, 3, ink);
        ball(187.4, 44.2, 10);
        break;
      case "ellipse-string":
      case "kepler-orbit":
      case "planet-retrograde":
      case "gravitation": {
        const k = id === "kepler-orbit",
          p = id === "planet-retrograde";
        if (id === "gravitation") {
          dotted(76, 78, 227, 78);
          ball(76, 78, 37);
          ball(227, 78, 20, orange);
          arrow(113, 78, 147, 78);
          arrow(207, 78, 173, 78, orange);
          label("F", 130, 61);
          label("F", 190, 61);
          line(76, 125, 227, 125, soft);
          label("r", 151, 113);
          break;
        }
        oval(146, 77, 105, 56, soft, 1.9);
        if (p) {
          oval(146, 77, 55, 30, soft);
          ball(146, 77, 13, orange);
          ball(196, 89, 9);
          ball(246, 94, 7, red);
          dotted(196, 89, 281, 98);
          arrow(176, 48, 197, 55);
          break;
        }
        const a = 146 - Math.sqrt(105 ** 2 - 56 ** 2);
        const x = 146 + 105 * cos(-1.18),
          y = 77 + 56 * sin(-1.18);
        if (k) {
          path([a, 77, x, y, 251, 77, a, 77], orange, 1.5, "#ffcf8260");
          ball(a, 77, 14, orange);
          ball(x, y, 8);
          arrow(x + 9, y + 2, x + 52, y + 12);
        } else {
          path([a, 77, x, y, 292 - a, 77], blue, 2.2);
          ball(a, 77, 5, orange);
          ball(292 - a, 77, 5, orange);
          label("F₁", a, 96);
          label("F₂", 292 - a, 96);
          ball(x, y, 6);
        }
        break;
      }
      case "car-vertical-throw":
        track(126);
        cart(199, 125, blue, "", true);
        curve((t) => [51 + 148 * t, 80 - 224 * t * (1 - t)], orange, 2.1, [5, 4]);
        ball(125, 24, 8, orange);
        dotted(199, 26, 199, 81);
        arrow(193, 61, 247, 61);
        label("v", 222, 46);
        break;
      case "projectile":
        axes();
        track(124, 38, 255);
        curve((t) => [38 + 211 * t, 123 - 360 * t * (1 - t)], blue, 2.1, [5, 4]);
        arrow(38, 123, 73, 63, red);
        label("v₀", 60, 53, red);
        ball(144, 33, 6);
        oval(38, 123, 31, 31, ink, 1.2, null, [], -1.04, 0);
        label("θ", 76, 103);
        break;
      case "pendulum":
      case "conical-pendulum":
        track(16, 90, 203);
        dotted(146, 17, 146, 125);
        line(146, 17, 198, 110, ink, 2.3);
        if (id === "pendulum") {
          dotted(146, 17, 94, 110);
          oval(146, 17, 106.6, 106.6, blue, 1.6, null, [4, 4], 1.06, 2.08);
          g.globalAlpha = 0.32;
          ball(94, 110, 12);
          ball(146, 124, 12);
          g.globalAlpha = 1;
        } else {
          oval(146, 110, 52, 18, blue, 1.9, null, [4, 3]);
          arrow(156, 128, 132, 128);
        }
        oval(146, 17, 39, 39, ink, 1.3, null, [], 1.06, pi / 2);
        label("θ", 160, 70);
        ball(198, 110, 12);
        ball(146, 17, 3, ink);
        break;
      case "spring-vertical":
        track(15, 109, 181);
        spring(145, 16, 145, 98);
        label("k", 171, 50);
        box(122, 98, 46, 34, "#cce5ff", blue);
        label("m", 145, 115);
        break;
      case "double-spring":
        track(110, 31, 265);
        box(31, 46, 9, 64, "#bfd2e6");
        box(256, 46, 9, 64, "#bfd2e6");
        spring(40, 86, 123, 86, 8);
        spring(173, 86, 256, 86, 8);
        box(123, 65, 50, 44, pale, blue);
        label("m", 148, 87);
        label("k₁", 82, 57);
        label("k₂", 215, 57);
        arrow(147, 39, 191, 39);
        label("x", 205, 36);
        break;
      case "spring-horizontal":
      case "spring-oscillation":
        if (id === "spring-oscillation") {
          axes(39, 80, "t", "x");
          line(39, 80, 39, 134, ink, 1.5);
          for (const s of [-1, 1]) {
            dotted(39, 80 + s * 39, 256, 80 + s * 39);
            label(s < 0 ? "A" : "−A", 21, 80 + s * 39, ink, 15);
          }
          wave(39, 256, 80, 39, 2.5);
        } else {
          track();
          box(37, 42, 10, 69, "#bfd2e6");
          spring(47, 87, 160, 87);
          label("k", 95, 59);
          box(160, 65, 54, 46, "#9acbff", blue);
          label("m", 187, 88);
          arrow(188, 47, 244, 47);
          label("x", 213, 32);
        }
        break;
      case "force-and-motion":
      case "non-inertial-frame":
        track();
        box(96, 59, 74, 52, "#a7d6ff", blue, 4);
        label("m", 133, 85);
        arrow(171, 83, 251, 83, red, 3);
        label("F", 213, 66, red);
        arrow(117, 35, 177, 35);
        label("a", 146, 20, blue);
        if (id === "non-inertial-frame") {
          arrow(95, 83, 21, 83, orange);
          label("−ma", 54, 66, orange);
        }
        break;
      case "ladder":
      case "rod-tension":
        track(127, 60, 262);
        line(66, 18, 66, 126, ink, 4);
        if (id === "ladder") {
          for (let k = 0; k < 2; k++) line(67, 26 + k * 14, 199 - k * 17, 126, orange, 3);
          for (let i = 1; i < 9; i++) line(67 + i * 13.2, 26 + i * 10, 67 + i * 11.5, 40 + i * 8.6, orange, 2);
          arrow(69, 35, 119, 35);
          arrow(191, 124, 191, 75);
          arrow(132, 79, 132, 119, red);
        } else {
          line(66, 30, 236, 93);
          line(66, 93, 236, 93, orange, 6);
          ball(66, 93, 5, ink);
          arrow(234, 92, 164, 66);
          label("T", 203, 60);
          arrow(151, 94, 151, 132, red);
          label("mg", 123, 120);
        }
        break;
      case "inclined-block":
      case "banked-curve":
      case "rolling-motion":
      case "mechanical-energy":
        path([37, 55, 251, 119, 37, 119, 37, 55], ink, 1.7, pale);
        g.save();
        g.translate(125, 81.32);
        g.rotate(Math.atan2(64, 214));
        if (id === "rolling-motion") {
          ball(0, -26, 26);
          line(0, -26, 0, -51);
          ball(0, -26, 3, ink);
          arrow(29, -26, 95, -26);
        } else if (id === "banked-curve") cart(14, 0, blue, "", true);
        else {
          box(-23, -35, 46, 35, "#93caff", blue);
          label("m", 0, -19);
          arrow(31, -20, 98, -20);
        }
        g.restore();
        if (id === "mechanical-energy") {
          dotted(92, 77, 92, 119);
          label("h", 79, 96);
        } else if (id === "inclined-block") {
          arrow(130, 64, 130, 109, red);
          arrow(130, 64, 144, 18, green);
        }
        break;
      case "center-of-mass-disk":
        oval(144, 76, 57, 57, blue, 2, "#cce5ff");
        oval(170, 76, 25, 25, blue, 1.6, "#f7fbff");
        dotted(62, 76, 238, 76);
        ball(144, 76, 3, ink);
        label("O", 148, 95);
        ball(138, 76, 4, red);
        label("G", 130, 57, red);
        break;
      case "coupled-pulley-dynamics":
      case "pulley-work": {
        const fixed = id === "coupled-pulley-dynamics";
        track(13, 87, 205);
        line(145, 14, 145, 45);
        oval(145, 45, 22, 22, ink, 2, pale);
        ball(145, 45, 4, ink);
        line(123, 45, 123, 98);
        line(167, 45, 167, 74);
        if (fixed) {
          box(146, 74, 42, 38, "#ffe0ad", orange);
          label("m₂", 167, 93);
        } else {
          oval(189, 74, 22, 22, ink, 2, "#ffe0ad");
          line(211, 74, 211, 13);
          line(189, 74, 189, 113);
          box(171, 113, 36, 20, "#a6d6ff", blue);
        }
        if (fixed) {
          box(105, 98, 36, 29, "#a6d6ff", blue);
          label("m₁", 123, 113);
        } else arrow(123, 97, 123, 134, red);
        break;
      }
      case "resultant-velocity":
      case "collision-2d":
        if (id === "resultant-velocity") {
          box(17, 29, 253, 92, pale, null);
          arrow(72, 113, 72, 40);
          arrow(72, 40, 222, 40, orange);
          dotted(72, 113, 222, 113);
          dotted(222, 113, 222, 40);
          arrow(72, 113, 222, 40, green, 3);
          label("v₁", 53, 75);
          label("v₂", 142, 24);
        } else {
          arrow(59, 84, 126, 84);
          ball(51, 84, 13);
          ball(143, 84, 14, orange);
          arrow(157, 76, 221, 31, orange);
          arrow(154, 94, 187, 135);
          dotted(144, 84, 254, 84);
        }
        break;
      case "loop-coaster":
        track(125);
        path([23, 27, 46, 75, 74, 111, 108, 125, 270, 125], blue, 3.6);
        oval(166, 76, 49, 49, blue, 3.6);
        ball(166, 36, 8, orange);
        arrow(148, 36, 100, 36, red);
        label("v", 118, 20);
        break;
      case "air-resistance":
        axes(43, 124, "t", "v");
        dotted(43, 35, 257, 35);
        curve((t) => [43 + 208 * t, 124 - 89 * (1 - exp(-5 * t))]);
        label("vₜ", 26, 35);
        line(43, 124, 85, 34, orange, 1.7, [5, 4]);
        break;
      case "rigid-equilibrium":
        track(122, 100, 205);
        path([123, 122, 150, 75, 177, 122, 123, 122], ink, 1.5, pale);
        line(43, 73, 252, 73, ink, 6);
        arrow(75, 26, 75, 70);
        arrow(243, 35, 243, 70, red);
        label("F₁", 52, 40);
        label("F₂", 217, 41);
        ball(150, 75, 5, orange);
        break;
      case "rigid-body-rotation":
      case "angular-momentum":
        oval(140, 80, 49, 49, blue, 1.8, pale);
        line(91, 80, 189, 80, ink, 2.6);
        ball(140, 80, 5, ink);
        ball(189, 80, 9, orange);
        if (id === "angular-momentum") {
          ball(91, 80, 9, orange);
          arrow(180, 80, 152, 80);
          arrow(101, 80, 128, 80);
        } else {
          arrow(189, 78, 189, 19, red);
          label("F", 209, 38, red);
        }
        oval(140, 80, 61, 61, blue, 2, null, [], 3.2, 4.9);
        arrow(138, 19, 157, 21);
        label("ω", 82, 33);
        break;
      case "galton-board":
        for (let i = 0; i < 6; i++) for (let j = 0; j <= i; j++) ball(150 - i * 14 + 28 * j, 20 + 14 * i, 3, ink);
        for (let i = -3; i < 4; i++)
          box(140 + i * 28, 133 - 34 * exp((-i * i) / 3), 20, 34 * exp((-i * i) / 3), "#89beff", blue);
        path([135, 10, 135, 26, 148, 39, 134, 53, 147, 67, 133, 81, 146, 96], orange, 2.4);
        ball(134, 54, 5, orange);
        break;
      case "dice-roll":
        for (const [x, y, n, c] of [
          [67, 32, 5, blue],
          [162, 49, 3, red],
        ]) {
          box(x, y, 70, 70, "white", c, 12);
          for (const [a, b] of [
            [16, 16],
            [35, 35],
            [54, 54],
            [16, 54],
            [54, 16],
          ].slice(0, n))
            oval(x + a, y + b, 6, 6, c, 0, c);
        }
        break;
      case "bowling":
        path([114, 13, 186, 13, 258, 142, 42, 142, 114, 13], "#c4a977", 1.3, "#ffefd2");
        for (let i = 0; i < 3; i++)
          for (let j = 0; j <= i; j++) {
            const x = 150 + (j - i / 2) * 21,
              y = 50 - i * 10;
            oval(x, y, 7, 12, soft, 1.3, "white");
            oval(x, y - 13, 5, 6, soft, 1.3, "white");
            line(x - 4, y - 7, x + 4, y - 7, red, 3);
          }
        ball(117, 115, 21);
        arrow(128, 93, 145, 68);
        break;
      case "venus":
        ball(62, 76, 28, orange);
        oval(204, 76, 20, 20, ink, 1, "#315387");
        oval(135, 76, 43, 55, soft, 1.5, null, [5, 4]);
        for (const a of [-1.1, 0.75, pi]) {
          const x = 135 + 43 * cos(a),
            y = 76 + 55 * sin(a);
          dotted(x, y, 204, 76);
          ball(x, y, 10, orange);
        }
        break;
      case "ideal-gas-process":
        axes(46, 124, "V", "p");
        for (const [a, c] of [
          [34, blue],
          [60, orange],
        ])
          curve((t) => [46 + a + 144 * t, 124 - (85 * a) / (a + 144 * t)], c, 2.6);
        label("T₂", 193, 69, orange);
        label("T₁", 134, 113, blue);
        break;
      case "gas-molecule":
      case "entropy-process":
      case "brownian-diffusion":
        box(45, 23, 202, 105, "#e5f3ff", ink, 4);
        for (let i = 0; i < 24; i++) {
          const x = 62 + (i % 6) * 30 + 6 * sin(i * 7),
            y = 39 + Math.floor(i / 6) * 25 + 6 * cos(i * 9);
          if (id === "gas-molecule") arrow(x, y, x + 15 * cos(i * 3.6), y + 13 * sin(i * 3.6), soft, 1.4);
          ball(x, y, 4.5, id === "entropy-process" && i % 2 ? orange : blue);
        }
        if (id === "brownian-diffusion") {
          path([72, 65, 123, 71, 106, 106, 140, 87, 134, 44, 171, 59, 166, 81, 199, 93, 183, 109], orange, 2);
          ball(183, 109, 11, orange);
        } else if (id === "entropy-process") dotted(146, 23, 146, 128, ink);
        break;
      case "heat-engine":
        box(86, 12, 120, 20, "#ffd5b5", orange);
        box(86, 118, 120, 20, "#badfff", blue);
        label("T₁", 146, 23, ink, 16);
        label("T₂", 146, 129, ink, 16);
        arrow(146, 34, 146, 55, orange);
        arrow(146, 95, 146, 116);
        oval(146, 75, 20, 20, ink, 1.7, pale);
        oval(146, 75, 11, 11, blue, 1.8, null, [], 0, 5.2);
        arrow(149, 64, 156, 69);
        arrow(167, 75, 237, 75, green);
        label("W", 209, 60);
        label("Q₁", 116, 46);
        label("Q₂", 116, 104);
        break;
      case "calorimetry":
        for (const x of [56, 176]) {
          const c = x === 56 ? orange : blue;
          box(x, 61, 68, 52, c + "4d", null);
          path([x, 38, x, 114, x + 68, 114, x + 68, 38], ink, 2);
          line(x, 61, x + 67, 61, c, 1.8);
          ball(x + 33, 94, 8, c);
          line(x + 33, 90, x + 33, 21, ink, 8);
          line(x + 33, 90, x + 33, 21, "white", 5);
          line(x + 33, 94, x + 33, x === 56 ? 34 : 67, c, 3.1);
        }
        arrow(130, 81, 168, 81, red);
        label("Q", 150, 62);
        break;
      case "thermal-conduction":
        box(
          42,
          53,
          210,
          46,
          (() => {
            const gradient = g.createLinearGradient(42, 0, 252, 0);
            gradient.addColorStop(0, "#ff9971");
            gradient.addColorStop(1, "#7cbbfa");
            return gradient;
          })(),
          ink,
          4,
        );
        label("T₁", 64, 33);
        label("T₂", 229, 33);
        arrow(89, 116, 199, 116, orange, 2.8);
        label("Q", 146, 78);
        break;
      case "thermal-expansion":
        for (let i = 0; i < 2; i++) {
          line(50, 41 + i * 9, 237, 41 + i * 9, i ? blue : orange, 8);
          curve((t) => [50 + 187 * t, 91 + 9 * i + 28 * t * t], i ? blue : orange, 8);
        }
        arrow(147, 55, 147, 86, red);
        label("ΔT", 175, 70);
        break;
      case "newton-cooling":
      case "radioactive-decay": {
        const cooling = id === "newton-cooling";
        axes(47, 124, "t", cooling ? "T" : "N");
        const end = cooling ? 94 : 124;
        dotted(47, end, 253, end);
        curve((t) => [47 + 204 * t, end - (end - 25) * Math.pow(0.5, 5 * t)], cooling ? orange : blue);
        if (cooling) label("T₀", 26, 95);
        else
          for (let i = 1; i < 3; i++) {
            const x = 47 + i * 40.8,
              y = 124 - 99 * Math.pow(0.5, i);
            dotted(x, 124, x, y);
            dotted(47, y, x, y);
            ball(x, y, 4, orange);
            label(i === 1 ? "T" : "2T", x, 137, ink, 15);
          }
        break;
      }
      case "phase-diagram":
        axes(38, 124, "T", "p");
        curve((t) => [38 + 72 * t, 124 - 39 * t * t], blue);
        line(110, 85, 134, 17, blue, 2.35);
        curve((t) => [110 + 124 * t, 85 - 57 * t * t - 9 * t], blue);
        ball(110, 85, 5, orange);
        ball(234, 19, 5, red);
        label("固体", 73, 54, ink, 14);
        label("液体", 166, 43, ink, 14);
        label("気体", 202, 95, ink, 14);
        break;
      case "wave":
      case "function-graph":
      case "wave-packet":
      case "beats":
        axes(32, 80, "x", "y");
        line(32, 80, 32, 136, ink, 1.5);
        if (id === "function-graph") {
          wave(32, 253, 80, 41, 1.5);
          curve((t) => [32 + 221 * t, 80 - 41 * cos(3 * pi * t)], orange);
        } else if (id === "wave") {
          wave(32, 252, 80, 39, 2.35);
          arrow(137, 23, 205, 23, orange);
          label("v", 216, 21);
        } else {
          const f = id === "beats" ? (t) => sin(t * 2 * pi) : (t) => exp(-35 * (t - 0.5) ** 2);
          for (const s of [-1, 1]) curve((t) => [32 + 224 * t, 80 + s * 46 * f(t)], soft, 1.5, [4, 4]);
          wave(32, 256, 80, 46, 12, blue, f);
        }
        break;
      case "air-column-resonance":
      case "string-standing-wave": {
        const tube = id === "air-column-resonance";
        if (tube) path([257, 31, 41, 31, 41, 120, 257, 120], ink, 3);
        else for (const x of [41, 257]) box(x - 4, 29, 8, 92, pale);
        dotted(41, 76, 257, 76);
        for (const s of [1, -1]) wave(41, 257, 76, 36 * s, tube ? 0.75 : 1.5, s === 1 ? blue : cyan);
        for (let x = 41; x <= 257; x += tube ? 144 : 72) ball(x, 76, 4, orange);
        break;
      }
      case "wave-reflection":
      case "wave-transmission": {
        const wall = id === "wave-reflection";
        if (wall) box(239, 23, 11, 104, pale);
        else dotted(147, 16, 147, 132, ink);
        const mid = wall ? 239 : 147;
        line(32, 77, mid, 77, soft);
        curve((t) => [
          32 + (mid - 32) * t,
          77 - 40 * exp(-130 * (t - 0.33) ** 2) + 29 * exp(-125 * (t - 0.78) ** 2),
        ]);
        arrow(54, 25, 100, 25);
        arrow(mid - 9, 121, mid - 48, 121, orange);
        if (!wall) {
          curve((t) => [147 + 117 * t, 77 - 27 * exp(-75 * (t - 0.48) ** 2)], orange, 3);
          arrow(184, 37, 226, 37, orange);
        }
        break;
      }
      case "circular-wave":
        oval(73, 77, 45, 45, ink);
        line(28, 77, 266, 77, soft);
        line(73, 23, 73, 131, soft);
        line(73, 77, 95.5, 38, blue, 2);
        dotted(95.5, 38, 153, 38);
        wave(132, 258, 77, 45, 1);
        ball(95.5, 38, 6, orange);
        ball(153, 38, 5, orange);
        break;
      case "light-rgb":
        box(31, 14, 232, 123, "#101b39", null, 9);
        g.globalCompositeOperation = "lighter";
        for (const [x, y, c] of [
          [147, 55, "#ee1410"],
          [122, 94, "#00e01a"],
          [172, 94, "#0410e9"],
        ])
          oval(x, y, 35, 35, c, 0, c);
        g.globalCompositeOperation = "source-over";
        break;
      case "sound-intensity":
      case "doppler-effect":
      case "interference-general": {
        const two = id === "interference-general",
          move = id === "doppler-effect";
        if (two) {
          for (const x of [106, 187]) {
            for (let i = 1; i < 6; i++) oval(x, 75, 13 * i, 13 * i, blue + "a9", 1.6);
            ball(x, 75, 6, orange);
          }
        } else {
          for (let i = 1; i <= 5; i++) {
            const x = move ? 149 - i * 9 : 111;
            oval(x, 76, 13 * i, 13 * i, blue, 1.8);
          }
          const x = move ? 149 : 111;
          ball(x, 76, 9, orange);
          label("S", x, 54);
          if (move) arrow(161, 76, 199, 76, orange);
          else {
            arrow(122, 76, 210, 76, green);
            label("r", 190, 58);
          }
          ball(230, 76, 8, green);
          label("O", 230, 55);
        }
        break;
      }
      case "huygens-diffraction":
      case "young-experiment":
      case "diffraction-grating": {
        const n = id === "young-experiment" ? 2 : id === "diffraction-grating" ? 6 : 1;
        for (let i = 0; i < 5; i++) line(38 + i * 15, 24, 38 + i * 15, 127, blue, 1.6);
        let y = 18;
        for (let i = 0; i < n; i++) {
          const next = 75 + (i - (n - 1) / 2) * (n === 2 ? 45 : 18);
          line(114, y, 114, next - 4, ink, 5);
          y = next + 4;
          for (let r = 15; r <= 120; r += 15)
            oval(
              114,
              next,
              r,
              r,
              blue + (n === 6 ? "4d" : "bb"),
              1.55,
              null,
              [],
              -Math.min(1.52, 57 / r),
              Math.min(1.52, 57 / r),
            );
        }
        line(114, y, 114, 133, ink, 5);
        if (n > 1) {
          box(251, 21, 13, 108, "#203451", null);
          for (let i = -3; i <= 3; i++) box(251, 73 + i * 16, 13, n === 2 ? 7 : 3, cyan, null);
        }
        break;
      }
      case "refraction":
      case "thin-film-interference": {
        const film = id === "thin-film-interference";
        box(21, film ? 57 : 77, 249, film ? 41 : 60, "#badeff", null);
        if (film) {
          line(21, 57, 270, 57, blue);
          line(21, 98, 270, 98, blue);
          arrow(82, 13, 119, 57, red);
          arrow(119, 57, 157, 13, orange);
          line(119, 57, 138, 98, red, 2);
          line(138, 98, 157, 57, red, 2);
          arrow(157, 57, 194, 13, red);
        } else {
          dotted(144, 12, 144, 139, ink);
          line(21, 77, 270, 77, blue);
          arrow(62, 20, 144, 77, red);
          arrow(144, 77, 179, 134, red);
          arrow(144, 77, 226, 20, orange, 1.6);
          label("n₁", 43, 59);
          label("n₂", 43, 105);
        }
        break;
      }
      case "air-wedge-interference":
        path([45, 107, 250, 63, 250, 74, 45, 118, 45, 107], blue, 1.7, pale);
        box(45, 118, 205, 11, pale, blue);
        for (let x = 85; x <= 231; x += 49) arrow(x, 19, x, 105 - (x - 45) * 0.215, orange);
        label("d", 265, 97);
        break;
      case "newton-rings":
      case "electron-diffraction":
        if (id === "newton-rings") {
          for (let i = 14; i >= 0; i--)
            oval(148, 75, Math.sqrt(i + 1) * 16, Math.sqrt(i + 1) * 16, blue, 0, i % 2 ? "#cadfff" : blue);
        } else {
          box(78, 8, 141, 133, "#142747", null, 8);
          for (const r of [19, 34, 52, 59]) oval(148, 75, r, r, "#5ae9ce", 2.5);
          ball(148, 75, 7, cyan);
        }
        break;
      case "prism-dispersion":
        path([88, 124, 147, 20, 206, 124, 88, 124], ink, 1.7, "#c6e8ffac");
        arrow(27, 91, 120, 68, ink);
        palette.forEach((c, i) => path([120, 68, 174 + i * 0.2, 68 + i * 0.44, 268, 84 + i * 8], c, 2.7));
        break;
      case "convex-lens":
      case "spherical-mirror": {
        const lens = id === "convex-lens",
          x = lens ? 150 : 237;
        line(23, 76, 268, 76, soft);
        if (lens) oval(150, 76, 11, 57, blue, 1.5, "#badfff9c");
        else oval(338, 76, 101, 101, blue, 3, null, [], pi - 0.57, pi + 0.57);
        arrow(x - 108, 76, x - 108, 39, ink, 3);
        path([x - 108, 39, x, 39, x + (lens ? 1 : -1) * 108, 113], orange, 1.8);
        if (lens) path([42, 39, 258, 113], red, 1.7);
        else path([129, 39, 237, 113, 129, 113], red, 1.6);
        for (const a of lens ? [-54, 54] : [-54]) {
          ball(x + a, 76, 3.2, ink);
          label("F", x + a, 92, ink, 15);
        }
        arrow(x + (lens ? 108 : -108), 76, x + (lens ? 108 : -108), 113, blue, 3);
        break;
      }
      case "polarization":
        for (let i = 0; i < 9; i++) {
          const x = 26 + i * 12;
          line(x - 8, 75 - 32 * sin(i), x + 8, 75 + 32 * sin(i), soft, 1.7);
        }
        box(127, 22, 37, 106, "#a1dafa86", blue);
        for (let x = 134; x < 163; x += 8) line(x, 27, x, 123, blue, 1.3);
        wave(166, 263, 75, 34, 1.5);
        arrow(185, 25, 238, 25, orange);
        break;
      case "forced-resonance":
      case "ac-circuit":
        axes(38, 125, id === "ac-circuit" ? "f" : "ω", id === "ac-circuit" ? "I" : "A");
        for (let i = 0; i < 2; i++)
          curve(
            (t) => [38 + 210 * t, 124 - 17 / Math.sqrt(0.032 + i * 0.1 + (1 - 4 * t * t) ** 2)],
            i === 0 ? blue : orange,
          );
        dotted(143, 29, 143, 124);
        label(id === "ac-circuit" ? "f₀" : "ω₀", 143, 138, ink, 16);
        break;
      case "reverse-belt":
        box(30, 87, 230, 39, pale, ink, 19);
        for (let i = 0; i < 6; i++) oval(50 + 38 * i, 106, 13, 13, ink, 1.5, "white");
        arrow(197, 137, 115, 137, red);
        ball(126, 45, 12);
        line(126, 57, 141, 83, blue, 5);
        line(126, 57, 110, 83, blue, 5);
        arrow(152, 45, 218, 45);
        break;
      case "coulomb-force":
        for (const d of [-1, 1]) {
          const x=150+50*d;
          ball(x,68,19,red);
          line(x-9,68,x+9,68,"white",3);
          line(x,59,x,77,"white",3);
          arrow(x+d*22,68,x+d*76,68,blue,3.4);
          dotted(x,90,x,117);
        }
        line(100,108,200,108,ink,1.6);
        label("r",150,123);
        break;
      case "electric-field-lines":
        for (let n=0;n<12;n++) {
          const a=n*turn/12;
          arrow(130+19*cos(a),75+19*sin(a),130+65*cos(a),75+65*sin(a),blue,1.8);
        }
        ball(130,75,17,red);
        line(122,75,138,75,"white",3);
        line(130,67,130,83,"white",3);
        arrow(208,75,265,75,green,3.2);
        ball(208,75,5,green);
        label("P",207,56,green);
        break;
      case "gauss-law":
        oval(150,77,63,63,blue,1.7,pale);
        oval(150,77,63,18,cyan,1.3,null,[4,4]);
        oval(150,77,19,63,cyan,1.3,null,[4,4]);
        for(let i=0;i<8;i++) {
          const a=(i+.5)*turn/8;
          arrow(150+40*cos(a),77+40*sin(a),150+75*cos(a),77+75*sin(a),orange);
        }
        ball(150,77,12,red);
        line(144,77,156,77,"white",2.5);
        line(150,71,150,83,"white",2.5);
        break;
      case "electric-potential-work":
        for (const r of [22,38,54]) oval(124,80,r,r,blue,1.45,null,[4,4]);
        ball(124,80,12,red);
        line(118,80,130,80,"white",2.4);
        line(124,74,124,86,"white",2.4);
        dotted(124,26,178,80);
        oval(124,80,54,54,orange,2.9,null,[],1.5*pi,turn);
        ball(124,26,5.4,ink);
        ball(178,80,5.4,ink);
        label("B",106,18);label("A",194,79);
        arrow(178,80,245,80,green);
        break;
      case "parallel-plate-capacitor":
        path([98,63,51,63,51,134,144,134],ink,2);
        path([202,63,249,63,249,134,156,134],ink,2);
        line(144,122,144,146,ink,2.5);
        line(156,127,156,141,ink,2.5);
        box(85,16,16,94,"#fabcb4",red);box(199,16,16,94,pale,blue);
        for(const y of [28,51,74,97]) {
          label("+",93,y,red,15);label("−",207,y,blue,15);
          arrow(110,y,190,y,green,2.1);
        }
        break;
      case "leaf-electroscope":
        box(113,53,122,82,"#e6f3fa",soft,12);
        box(106,133,136,8,ink,ink,3);
        line(174,30,174,79,orange,6);
        for(const d of [-1,1]){
          line(174,78,174+d*31,117,"#d69517",6);
          label("+",174+d*42,106,red,17);
        }
        box(158,46,32,12,ink,ink,3);
        box(143,23,62,13,"#f4be57",orange,6);
        box(37,17,88,24,red,red,8);
        for(const x of [51,71,91,111])label("+",x,29,"white",16);
        for(const x of [153,174,195])label("−",x,14,blue,18);
        break;
      case "electric-field":
        for (const s of [-1, 1])
          for (const amp of [25, 51, 76]) {
            g.beginPath();
            g.moveTo(77, 75);
            g.bezierCurveTo(108 - amp, 75 + s * amp, 187 + amp, 75 + s * amp, 218, 75);
            finish(blue, 1.6);
            arrow(139, 75 + s * 0.75 * amp, 156, 75 + s * 0.75 * amp, blue, 1.8);
          }
        arrow(77, 75, 157, 75);
        line(155, 75, 218, 75, blue, 1.8);
        for (const [x, c, sign] of [
          [77, red, "+"],
          [218, blue, "−"],
        ]) {
          ball(x, 75, 15, c);
          label(sign, x, 74, ink, 22);
        }
        break;
      case "meter-lab": {
        path([35, 65, 35, 30, 256, 30, 256, 125, 35, 125, 35, 83], ink, 3);
        line(18,65,52,65,ink,3);
        line(26,83,44,83,ink,6);
        label("+",19,51,red,16);
        oval(110,30,21,21,green,2.6,"#dbf9ef");
        label("A",110,30,ink,23);
        path([155,30,155,90,256,90],blue,3);
        for(const x of [155,256]) ball(x,30,4,ink);
        oval(204,90,22,22,blue,2.6,"#deebff");
        label("V",204,90,ink,22);
        oval(204,30,18,18,orange,2.5,"#ffe898");
        line(192,18,216,42,ink,2.2);
        line(192,42,216,18,ink,2.2);
        break;
      }
      case "ohm-water": {
        const loop = [36, 122, 36, 29, 134, 29, 134, 122, 36, 122];
        path(loop, blue, 10);
        path(loop, "#92ddfc", 6);
        arrow(67, 18, 100, 18, blue);
        arrow(100, 133, 67, 133, blue);
        oval(36, 76, 17, 17, green, 2, "#d1fff7");
        for (let i = 0; i < 8; i++) {
          const a = turn * i / 8;
          line(36, 76, 36 + 12 * cos(a), 76 + 12 * sin(a), green, 3);
        }
        ball(36, 76, 4, ink);
        oval(109, 76, 25, 25, orange, 3, "#fff0cb");
        for (let i = 0; i < 10; i++) {
          const a = turn * i / 10;
          line(109, 76, 109 + 25 * cos(a), 76 + 25 * sin(a), orange, 2);
        }
        ball(109, 76, 5, orange);
        path([180, 67, 180, 29, 259, 29, 259, 122, 180, 122, 180, 83], ink, 2.8);
        line(164, 67, 196, 67, ink, 2.8);
        line(172, 83, 188, 83, ink, 6);
        arrow(204, 18, 232, 18, orange);
        oval(259, 76, 21, 21, orange, 2, "#ffed9c");
        path([245, 61, 273, 91], ink, 2.6);
        path([245, 91, 273, 61], ink, 2.6);
        for (const i of [-1, 1]) for (const j of [-1, 1])
          line(259 + i * 20, 76 + j * 20, 259 + i * 26, 76 + j * 26, orange, 2);
        break;
      }
      case "dc-circuit":
      case "capacitor":
      case "internal-resistance":
      case "lr-circuit":
      case "rc-circuit": {
        const split = id === "dc-circuit" || id === "capacitor";
        const cap = (x, y) => {
          for (const dx of [-5, 5]) line(x + dx, y - 15, x + dx, y + 15, blue, 3.2);
          line(x - 19, y, x - 5, y);
          line(x + 5, y, x + 19, y);
        };
        const res = (x, y) => box(x - 20, y - 8, 40, 16, "#ffdfb8", orange);
        const circuit = (y) => {
          line(65, y, 128, y);
          line(167, y, 231, y);
          if (id === "capacitor") cap(147, y);
          else if (id === "lr-circuit") {
            for (let i = 0; i < 4; i++) oval(132.5 + 10 * i, y, 5, 9, blue, 2.2, null, [], pi, turn);
          } else res(147, y);
        };
        path([130, 116, 65, 116, 65, 38]);
        path([231, 38, 231, 116, 148, 116]);
        circuit(38);
        if (split) circuit(78);
        line(130, 116, 134, 116);
        line(134, 100, 134, 132, ink, 2.6);
        line(143, 108, 143, 124, ink, 3);
        line(143, 116, 148, 116);
        if (id === "rc-circuit") {
          box(224, 66, 14, 12, "#f5f9ff", null, 0);
          line(216, 65, 246, 65, blue, 3);
          line(216, 79, 246, 79, blue, 3);
          label("C", 257, 72);
        }
        if (id === "internal-resistance" || id === "lr-circuit") res(190, 116);
        label(id === "capacitor" ? "C₁" : id === "lr-circuit" ? "L" : "R", 148, 18);
        arrow(65, 95, 65, 58, red);
        label("I", 48, 74, red);
        break;
      }
      case "wheatstone-bridge":
        path([149, 17, 58, 72, 149, 127, 240, 72, 149, 17]);
        line(58, 72, 240, 72);
        for (let i = 0; i < 4; i++) {
          g.save();
          g.translate(149 + (i % 2 ? 46 : -46), 72 + (i < 2 ? -28 : 28));
          g.rotate([-0.54, 0.54, 0.54, -0.54][i]);
          box(-19, -8, 38, 16, i === 3 ? pale : "#ffdfb8", i === 3 ? blue : orange);
          g.restore();
        }
        oval(149, 72, 17, 17, ink, 1.6, "white");
        label("G", 149, 72);
        label("Rₓ", 221, 120, blue);
        break;
      case "magnetic-field-current":
        for (let i = 0; i < 3; i++) {
          const x = 146 - 35 - 31 * i;
          oval(146, 78, 146 - x, 15 + i * 9, blue, 1.8);
          arrow(134, 93 + i * 9, 154, 93 + i * 9);
        }
        arrow(146, 133, 146, 12, orange, 4.5);
        label("I", 166, 26);
        label("B", 229, 124, blue);
        break;
      case "parallel-current-force":
        for (let i = 0; i < 2; i++) {
          const x = i ? 211 : 86;
          line(x, 20, x, 129, orange, 6);
          arrow(x, 69, x, 24, ink, 2.9);
          label(i ? "I₂" : "I₁", x + 20, 36);
          arrow(x, 86, x + (i ? -48 : 48), 86);
          label("F", x + (i ? -26 : 26), 68, blue);
        }
        break;
      case "coil-ring-induction":
        for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++) oval(147 + s * 75, 78, 16 + i * 12, 33 + i * 12, blue + "cb", 1.6);
          arrow(147 + s * 23, 96, 147 + s * 23, 56);
        }
        oval(147, 82, 80, 28, orange, 5);
        oval(147, 82, 19, 8, "#df9f09", 4);
        for (const x of [127, 167]) oval(x, 82, 11, 20, red, 1.7);
        arrow(147, 44, 147, 79, red);
        break;
      case "electromagnetic-induction":
        for (const [x, c, t] of [
          [30, red, "N"],
          [215, blue, "S"],
        ]) {
          box(x, 34, 50, 83, c + "40", c, 5);
          label(t, x + 25, 76, c, 24);
        }
        for (let y = 43; y < 118; y += 22) arrow(84, y, 211, y, soft, 1.7);
        path([118, 47, 178, 20, 178, 104, 118, 131, 118, 47], orange, 4);
        dotted(148, 10, 148, 140, ink);
        oval(148, 80, 28, 10, blue, 2, null, [], 0, 4.9);
        arrow(122, 84, 121, 73);
        break;
      case "transformer":
        box(67, 29, 161, 92, "#e3ebf6", ink, 10);
        box(101, 52, 93, 46, "white", ink, 5);
        for (const [x, count, c] of [
          [83, 8, blue],
          [211, 4, orange],
        ]) {
          for (let i = 0; i < count; i++) oval(x, 48 + (i * 56) / (count - 1), 27, 6, c, 2);
          label(x === 83 ? "N₁" : "N₂", x, 15);
        }
        arrow(121, 40, 175, 40, green);
        arrow(175, 109, 121, 109, green);
        break;
      case "motional-emf":
        fieldGrid();
        path([247, 44, 43, 44, 43, 109, 247, 109], ink, 3.5);
        line(155, 36, 155, 117, orange, 7);
        arrow(167, 78, 225, 78);
        label("v", 197, 61);
        arrow(155, 100, 155, 51, red, 2.5);
        label("I", 136, 76);
        break;
      case "velocity-selector":
      case "hall-effect":
        if (id === "hall-effect") box(49, 41, 200, 69, "#c9e5ff", blue, 4);
        else for (const y of [37, 115]) line(48, y, 249, y, ink, 4);
        fieldGrid(68, 232);
        arrow(41, 76, 244, 76);
        ball(144, 76, 8, orange);
        arrow(144, 76, 144, 42, red);
        arrow(144, 76, 144, 109, green);
        label("+", 48, 23);
        label("−", 48, 131);
        label("v", 216, 61);
        break;
      case "magnetic-lorentz":
      case "mass-spectrometer":
      case "cyclotron":
        fieldGrid();
        if (id === "cyclotron") {
          curve((t) => [145 + (2 + t * 60) * cos(7 * turn * t), 77 + (2 + t * 60) * sin(7 * turn * t)], blue, 1.7);
          ball(207, 77, 6, orange);
        } else if (id === "mass-spectrometer") {
          line(39, 120, 254, 120, ink, 3);
          for (const [r, c] of [
            [89, blue],
            [58, orange],
          ])
            oval(63 + r, 120, r, r, c, 2.5, null, [], pi, turn);
          arrow(63, 133, 63, 89, ink);
        } else {
          oval(141, 77, 54, 54, blue, 2.5);
          ball(195, 77, 9, orange);
          arrow(195, 77, 195, 21);
          arrow(195, 77, 144, 77, red);
          label("F", 164, 59, red);
          label("v", 214, 38);
        }
        break;
      case "photoelectric-effect":
        box(47, 104, 205, 25, "#ccd6df", ink);
        curve((t) => [41 + 93 * t, 25 + 79 * t + 6 * sin(10 * pi * t)], "#8c46de", 2.3);
        label("hν", 83, 29);
        for (let i = 0; i < 3; i++) {
          const x = 134 + 28 * i;
          arrow(x, 103, x + 32, 50 - i * 7, blue);
          ball(x + 32, 50 - i * 7, 6);
        }
        label("e⁻", 221, 22);
        break;
      case "atomic-spectrum":
        nucleus(96, 75, 9);
        for (const r of [24, 41, 58]) oval(96, 75, r, r, soft, 1.7);
        ball(137, 34, 6);
        arrow(133, 38, 113, 58, blue);
        wave(147, 228, 45, 6, 5, red);
        box(180, 77, 77, 31, ink, null);
        for (let i = 0; i < 5; i++)
          line(188 + i * i * 3.7, 78, 188 + i * i * 3.7, 107, palette[6 - i - (i === 4 ? 2 : 0)], 2.7);
        break;
      case "rutherford-scattering":
        nucleus(151, 75, 16);
        for (let i = 0; i < 3; i++) {
          const y = 32 + 15 * i;
          curve((t) => [33 + 199 * t, y - (11 + 15 * i) * Math.pow(t, 3 + i)], blue, 2.1);
          ball(53, y, 5, orange);
        }
        curve((t) => [33 + 102 * sin(t * 2.7), 74 + 56 * t * t], red);
        break;
      case "xray-bragg":
        for (let y = 78; y <= 117; y += 39) {
          dotted(38, y, 262, y);
          for (let i = 0; i < 7; i++) ball(43 + 35 * i, y, 6);
        }
        for (let i = 0; i < 2; i++) {
          const x = 113 + i * 35,
            y = 78 + i * 39;
          line(x - 81, y - 57, x, y, orange, 2.4);
          arrow(x, y, x + 81, y - 57, orange);
        }
        label("d", 264, 98);
        label("θ", 79, 67);
        break;
      case "compton-scattering":
        wave(27, 133, 74, 9, 6);
        ball(133, 74, 8);
        curve((t) => [133 + 107 * t, 74 - 47 * t + 8 * sin(8 * pi * t)], orange, 2.2);
        arrow(133, 74, 231, 124);
        label("e⁻", 243, 127);
        dotted(133, 74, 250, 74);
        label("θ", 180, 62);
        break;
      case "nuclear-reaction":
        nucleus(59, 55, 18);
        nucleus(59, 104, 14);
        arrow(94, 80, 161, 80, green, 2.8);
        nucleus(207, 80, 28);
        label("ΔE", 129, 57);
        ball(244, 34, 6, orange);
        break;
      case "binding-energy-curve":
        axes(39, 125, "A", "E/A");
        curve((t) => [39 + 217 * t, 125 - 110 * (1 - exp(-24 * t)) ** 0.72 + 18 * t * t + 6 * t], blue);
        ball(86, 18, 4, orange);
        label("Fe", 86, 38);
        break;
      case "fission-chain-reaction":
        nucleus(62, 76, 18);
        for (const y of [41, 112]) {
          arrow(83, 76, 135, y, soft);
          nucleus(150, y, 13);
          for (const offset of [-20, 20]) {
            arrow(166, y, 222, y + offset, soft);
            nucleus(234, y + offset, 9);
          }
        }
        break;
      case "radiation-shielding":
        for (const [x, w] of [
          [99, 4],
          [152, 13],
          [208, 34],
        ])
          box(x, 21, w, 111, "#cbd7e8", soft, 1);
        for (const [y, end, tag, c] of [
          [43, 99, "α", orange],
          [78, 152, "β", blue],
          [113, 263, "γ", green],
        ]) {
          label(tag, 33, y);
          arrow(48, y, end, y, c, 2.5);
        }
        break;
      default:
        axes(32, 80);
        wave(32, 253, 80, 36, 2);
    }
  }
  window.drawPhysicsPreview = draw;
})();
