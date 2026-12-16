/* SVG instruments and cable routes. Coordinates are in bench units (900 × 504). */
(function (root) {
  "use strict";
  const model = root.MeterModel;
  const ink = "#162936", amp = "#3de2cf", volt = "#baacff", gold = "#ffce67";
  const unit = (id, max) => id === "V" ? "V" : max < 1 ? "mA" : "A";
  const number = n => Number(n.toFixed(3)).toString();
  const scale = (id, max) => id === "M" && max < 1 ? 1000 : 1;
  const amount = (id, n, max) => number(n * scale(id, max)) + " " + unit(id, max);
  const fmt = (id,n) => id === "P" ? n+" V" : id==="M"||id==="V" ? amount(id,n,n) : n+" Ω";
  function name(pin) {
    const [id,side] = pin;
    if (id==="J" || id==="K") return "分岐点 " + (id==="J"?"1":"2");
    if (model.negative(pin)) return (id === "M" ? "電流計" : "電圧計")+" − "+fmt(id,model.jackValue(pin));
    const label = {P:"電池", M:"電流計", V:"電圧計"}[id];
    return label ? label + (side==="L"?" ＋":" −") : "豆電球 "+id + (side==="L"?" 左":" 右");
  }
  const meter = p => p.id==="M" || p.id==="V";
  const size = p => meter(p) ? (p.size || 1) : 1;
  // Jack colours identify the physical connection, never the sign of a current.
  const leads = {ML:"#ff705b", M1:"#38d59b", M2:"#2dbeff", M3:"#b29aff",
    VL:"#ff596f", V1:"#f79549", V2:"#ff82cf", V3:"#ffd34f"};
  function wireColors(a,b) {
    if(leads[a] && leads[b]) return [leads[a],leads[b]];
    return [leads[a] || leads[b] || ([a,b].includes("PL")?"#ff7765":
      [a,b].includes("PR")?"#98afce":"#d4e3e8")];
  }
  function bounds(p) {
    if (p.kind==="junction") return [20,20];
    if (p.kind==="lamp") return [94,76];
    if (p.kind==="battery") return [134,60];
    return [Math.ceil(107*size(p)),Math.ceil(106*size(p))];
  }
  function pinAt(p, side) {
    const sign = side==="L" ? -1 : 1;
    if (p.kind==="junction") return [p.x,p.y];
    if (meter(p)) return [p.x+({L:-80,1:-33,2:22,3:77})[side]*size(p),p.y+57*size(p)];
    return p.kind==="battery" ? [p.x+sign*118,p.y] : [p.x+sign*82,p.y+12];
  }
  const grad = (id, colors, dir="y") =>
    `<linearGradient id="${id}" x2="${dir==='y'?0:1}" y2="${dir==='y'?1:0}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  const defs = `<defs>
    ${grad("housing",["#547386","#385363","#20394b","#122534"])}
    ${grad("base",["#415465","#233846","#101e29"])}
    ${grad("dial",["#d1d9d7","#f9f7e9","#e7e9dd"])}
    ${grad("steel",["#94a7ad","#f1f2ed","#8698a3","#546974","#9faeb6"])}
    ${grad("brass",["#7d4b24","#ffe6ab","#dea65b","#8c5228","#573a27"],"x")}
    ${grad("copper",["#9b4d25","#ffc18e","#cb7133","#79391f"])}
    ${grad("wrap",["#102132","#364a5c","#142332","#0d1823"])}
    ${grad("glass",["#e7f7ff38","#b7d8eb20","#92acc636","#b9e2f763"])}
    ${grad("red",["#ffab96","#ff5746","#a6262e"])}
    ${grad("black",["#647486","#273747","#09151d"])}
    <radialGradient id="glow"><stop stop-color="#fffcbd"/><stop offset=".3" stop-color="#ffcf4a" stop-opacity=".76"/><stop offset="1" stop-color="#ffa522" stop-opacity="0"/></radialGradient>
    <radialGradient id="light"><stop stop-color="#fff"/><stop offset=".65" stop-color="#fff7b5"/><stop offset="1" stop-color="#ffbb41"/></radialGradient>
    <filter id="shade" x="-.35" y="-.35" width="1.7" height="1.8"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#020f19" flood-opacity=".53"/></filter>
  </defs>`;
  function rect(x,y,w,h,r,fill,stroke="none",sw=1) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  }
  const line = (d,c,w=2,more="") => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none" ${more}/>`;
  const circle = (x,y,r,c,s="none",w=1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
  const label = (x,y,t,size=16,color="white",weight=700) =>
    `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}" font-weight="${weight}">${t}</text>`;
  function screw(x,y) {
    return circle(x,y,4,"#7e8e94","#203548")+line(`M${x-1.6} ${y+1.6}l3.2-3.2`,"#2c4048",1.5);
  }
  function battery(p) {
    const count = p.value / 1.5, width=178/count;
    let cells = "";
    for(let i=0;i<count;i++) {
      cells += `<g transform="translate(${-89+i*width} -22)">
        ${rect(0,13,10,16,2,"url(#steel)") + rect(5,0,width-7,42,5,"url(#wrap)","#0b1924",2)}
        ${rect(5,0,(width-7)*.36,42,3,"url(#copper)") + rect(width-6,2,4,38,1,"url(#steel)")}
        ${label(5+(width-7)*.18,27,"+",18) + label(width*.68+3,26,"1.5 V",count===3?11:15,"#e9f2ec")}
      </g>`;
    }
    return `<g filter="url(#shade)">
      ${rect(-124,-25,248,50,12,"url(#base)","#6d8c9a")}
      ${rect(-105,-37,210,76,12,"url(#housing)","#8ba2af",1.6)}
      ${rect(-98,-28,196,54,7,ink,"#142431",2)}
      ${cells}
      ${rect(-66,29,132,27,8,"#0e2130","#597785")}
      ${label(0,49,"電池  "+fmt("P",p.value),17)}
      ${label(-118,-29,"＋",22,"#ff9685")+label(118,-29,"−",24,"#dcebf4")}
    </g>`;
  }

  function bulb(p, selected, b, hint) {
    const power = b?.watts || 0, intensity = power ? Math.pow(power/(power+0.45), .58) : 0;
    const glass = "M-17 1C-18-10-35-15-35-39a35 35 0 0 1 70 0C35-15 18-10 17 1Z";
    return `<g data-watts="${power}">
      <g filter="url(#shade)">
        ${rect(-92,-12,184,57,12,"url(#base)",selected?gold:"#8298a5",selected?2.7:1)}
        ${rect(-63,-22,126,65,10,"url(#housing)","#647c87",1.2)}
        ${screw(-51,22)+screw(51,22)}
        <ellipse cy="10" rx="41" ry="19" fill="#142735" stroke="#6b8291" stroke-width="2"/>
        <ellipse cy="6" rx="34" ry="15" fill="url(#steel)" />
        ${rect(-22,-7,44,23,8,"url(#brass)","#584331")}
        ${line("M-20 0 20-4M-20 6 20 2M-17 12 18 8","#614229",3)}
        <path d="${glass}" fill="url(#glass)" stroke="#c4e2ee" stroke-width="2"/>
        <path d="${glass}" fill="url(#light)" opacity="${intensity}"/>
        ${line("M-8-5-14-37M8-5 14-37","#697e86",3)}
        ${line("M-14-37l4-4 4 8 4-8 4 8 4-8 4 8 4-4",power?"#fffec2":"#efb077",2.6)}
        ${line("M-27-41a27 27 0 0 1 20-24","#fbffffaa",5)+circle(-26,-32,2.8,"white")}
      </g>
      <g opacity="${intensity}" pointer-events="none">
        ${circle(0,-37,99,"url(#glow)")+circle(0,-39,23,"url(#glow)")}
      </g>
      ${rect(-58,32,116,34,9,selected?gold:"#172e3a",selected?"#ffe7a8":"#73919d",1.5)}
      ${label(-33,56,p.id,23,selected?ink:"white",800)+line("M-14 40v18",selected?"#b1853d":"#516878",1)}
      ${label(20,55,fmt(p.id,p.value),17,selected?ink:"#e6f2f6")}
      ${selected ? label(58,-37,"測定",16,gold) : ""}
      ${hint ? line("M-73 32h146",hint,2):""}
    </g>`;
  }
  // A single angular scale and a single needle shared by all three ranges.
  const divisions = id => id==="M" ? 50 : 30;
  const angle = ratio => -53 + Math.min(1.09,Math.max(-.07,ratio))*106;
  const rows = ["外側","中央","内側"];
  function scaleFace(id,highlight,large=false,selectable=false) {
    const [ox,oy]=large?[330,338]:[0,12];
    const xy=(r,degrees)=>{
      const a=degrees*Math.PI/180;
      return [ox+r*Math.sin(a),oy-r*Math.cos(a)];
    };
    const pos=(r,t)=>xy(r,angle(t));
    const arc=r=>"M"+pos(r,0)+"A"+r+" "+r+" 0 0 1 "+pos(r,1);
    let art="", numerals="", targets="";
    const count=divisions(id);
    for (let j=0;j<3;j++) {
      const token=id+(j+1), max=model.jackValue(token), active=token===highlight;
      const radius=large?298-j*84:91-j*22;
      const color=active?"#004f41":ink;
      art+='<g data-scale="'+token+'" class="scale'+(active?' lit':'')+'">';
      numerals+='<g class="dial-numbers" data-labels="'+token+'" stroke="'+(active?(large?"#ffdf78":"#ffe799"):"#f5f4e9")+'" stroke-width="'+(large?3:1.1)+'" paint-order="stroke" stroke-linejoin="round">';
      if(active) art+=line(arc(radius),large?"#ffdf78":"#ffe799",large?58:19);
      art+=line(arc(radius),color,large?1.5:.7);
      for(let i=0;i<=count;i++){
        const major=i%10===0, mid=i%5===0, t=i/count;
        const depth=large?(major?21:mid?15:9):(major?7.4:mid?5.4:3.3);
        art+=line("M"+pos(radius,t)+"L"+pos(radius-depth,t),color,
          large?(major?3:mid?2.4:1.5):(major?1.45:mid?1.05:.72),'class="tick"');
        if(major){
          const [x,y]=pos(radius+(large?20:9.3),t);
          const text=number(t*max*scale(id,max));
          numerals+=label(x,y+(large?7:3.7),text,large?23:(j===1?10.8:11.7),color,active?820:690);
        }
      }
      const [ux,uy]=xy(radius+(large?9:5),large?63+j*4:65+j*5);
      numerals+="</g>";
      art+=label(ux,uy+(large?7:3.3),unit(id,max),large?20:9.7,color,700)+"</g>";
      if(selectable) targets+=line(arc(radius),"transparent",76,'data-pick-scale="'+token+'"');
    }
    return {art,numerals,targets};
  }
  function dial(p, reading, prev, fault, socket, showValues) {
    const color=p.id==="M"?amp:volt;
    const labels=model.sides(p.id).map(side=>{
      const [x]=pinAt({...p,x:0,size:1},side), token=p.id+side;
      const text=side==="L"?"＋":fmt(p.id,model.jackValue(token)).replace(" ","");
      return (socket===token?rect(x-27,76,54,23,6,gold):"")+
        label(x,93,text,side==="L"?21:text.length>=4?14:16,side==="L"?"#ff9d8e":token===socket?ink:"white",760);
    }).join("");
    const theta=angle((reading||0)/p.value);
    const tilt=angle(prev||0);
    const face=scaleFace(p.id,showValues?socket:null);
    return `<g class="instrument${fault?" slammed":""}" data-angle="${theta}" transform="scale(${size(p)})" filter="url(#shade)">
      ${rect(-104,-103,208,206,15,"url(#base)",color,2)}
      ${rect(-99,-98,198,123,10,"url(#housing)","#728891")}
      ${rect(-95,-95,190,116,7,"url(#dial)","#142635",2)}
      ${line("M73 -42l6 9","#e74232",3)}
      ${face.art}
      <g transform="translate(0 12)"><g class="needle" style="transform:rotate(${theta}deg)" data-start="${tilt}">
        ${line("M0 5V-92","#bc231d",1.85,'opacity=".88"')}
      </g></g>
      ${face.numerals+circle(0,12,5.5,ink,"#869190",1.5)}
      ${screw(-92,32)}
      ${line("M-48 36v-5H97v5","#a4becf",1.6)}
      ${rect(11,23,28,16,4,"#1e3646")+label(25,37,"−",21,"#f0fbff")}
      ${labels}
    </g>`;
  }

  function post(p, side, selected, active) {
    const [x,y] = pinAt(p,side), pin=p.id+side;
    const metal = p.kind==="lamp" || p.kind==="junction";
    const grip = metal ? "url(#brass)" : side==="L"?"url(#red)":"url(#black)";
    return `<g data-pin="${pin}" role="button" tabindex="0" aria-pressed="${selected}"
        aria-label="${name(pin)}" transform="translate(${x} ${y}) scale(${Math.max(.76,size(p))})">
      <title>${name(pin)}</title>
      ${leads[pin] ? circle(0,0,18,"#0b1a25",leads[pin],active?5.5:2.4) : ""}
      ${circle(0,0,16,"#101d25","#adbdc3",1.3)+circle(0,0,13,grip)+circle(0,0,7,"#112532","#f6e5c8",1.8)}
      <circle class="halo" r="21" fill="transparent" stroke-width="3"/>
      ${circle(0,0,meter(p)&&size(p)<.7?19:24,"transparent")}
    </g>`;
  }
  function corners(points) {
    const pts = [];
    for (const p of points) {
      let a=pts.at(-2), b=pts.at(-1);
      if (b && b[0]===p[0] && b[1]===p[1]) continue;
      if (a && ((a[0]===b[0] && b[0]===p[0]) || (a[1]===b[1] && b[1]===p[1]))) pts.pop();
      pts.push(p);
    }
    let d = "M"+pts[0];
    function towards(a,b) {
      const scale = Math.min(.45, 21 / (Math.hypot(a[0]-b[0],a[1]-b[1]) || 1));
      return [a[0]+(b[0]-a[0])*scale, a[1]+(b[1]-a[1])*scale];
    }
    for(let i=1;i<pts.length-1;i++) {
      const p=pts[i];
      d+="L"+towards(p,pts[i-1])+"Q"+p+" "+towards(p,pts[i+1]);
    }
    return d+"L"+pts.at(-1);
  }
  // Rectilinear visibility graph surrounding the equipment. Penalize bends
  // and shared segments so that a removable cable has a visible section.
  function router(board) {
    const ends={}, exits={}, boxes=[], xs=new Set([10,155,232,278,330,570,622,668,745,890]), ys=new Set([10,184,215,244,293,315,342,370,454,494]);
    const bound = (a,max) => Math.min(max,Math.max(10,a));
    for (const p of board.parts) {
      const [w,h]=bounds(p);
      if (p.kind!=="junction") {
        const l=bound(p.x-w-7,890), r=bound(p.x+w+7,890);
        const t=bound(p.y-h-6,494), b=bound(p.y+h+6,494);
        boxes.push({l,r,t,b,id:p.id});
        xs.add(l).add(r); ys.add(t).add(b);
      }
      for(const side of model.sides(p.id)){
        const pin=p.id+side;
        const [x,y] = ends[pin]=pinAt(p,side);
        const u=meter(p)||p.kind==="junction"?x:bound(p.x+(w+8)*(side==="L"?-1:1),890);
        const v=meter(p)?bound(p.y+h+12,494):y;
        exits[pin]=[u,v];
        xs.add(u); ys.add(v);
      }
    }
    const X=[...xs].sort((a,b)=>a-b), Y=[...ys].sort((a,b)=>a-b);
    const tracks=[], adjacency=new Map();
    function save(points) {
      for(let i=1;i<points.length;i++) {
        const [x,y]=points[i-1], [u,v]=points[i];
        if(x===u && y===v) continue;
        tracks.push(x===u?[2,x,Math.min(y,v),Math.max(y,v)]:[1,y,Math.min(x,u),Math.max(x,u)]);
      }
      return corners(points);
    }
    // Use the original classroom layout when clear. Do not route a wire to
    // another post through a junction that it does not actually touch.
    const original=board.name!=="free" && model.preset(board.name).parts.every(base=>{
      const now=board.parts.find(p=>p.id===base.id);
      return now && now.x===base.x && now.y===base.y;
    });
    function presetLead(a,b) {
      if(!original) return null;
      const pair=model.circuits[board.name].leads.find(s=>s===a+" "+b || s===b+" "+a);
      if(!pair)return null;
      const [from,to]=pair.split(" "), [x,y]=ends[from], [u,v]=ends[to];
      const via = from==="PL" ? [[Math.min(u,300),y],[Math.min(u,300),v]] :
        to==="PR" ? [[Math.max(x,600),y],[Math.max(x,600),v]] :
        from==="JL" ? [[x,v]] : to==="KL" ? [[u,y]] : [];
      const points=[[x,y],...via,[u,v]];
      const intersects=points.some(([x,y],i)=>{
        if(!i)return false;
        const [u,v]=points[i-1];
        return boxes.some(({id,l,r,t,b})=>(id==="M"||id==="V")&&
          Math.max(x,u)>l && Math.min(x,u)<r && Math.max(y,v)>t && Math.min(y,v)<b);
      });
      return intersects?null:save(a===from?points:points.reverse());
    }
    function overlap([x,y],[u,v],dir,a,b) {
      const [axis,lo,hi]=dir===1?[y,Math.min(x,u),Math.max(x,u)]:[x,Math.min(y,v),Math.max(y,v)];
      let penalty=0;
      for(const [other,k,min,max] of tracks) {
        if(other!==dir||Math.abs(k-axis)>=21)continue;
        const n=Math.min(hi,max)-Math.max(lo,min);
        if(n>0)penalty+=n*(k===axis?7:4);
      }
      for(const pin of ["JL","KL"]) {
        if(!ends[pin]||a===pin||b===pin)continue;
        const [c,d]=dir===1?ends[pin]:[ends[pin][1],ends[pin][0]];
        if(Math.abs(d-axis)<22&&c>=lo-14&&c<=hi+14)penalty+=180;
      }
      return penalty;
    }
    const index=(i,j)=>j*X.length+i;
    const pos=k=>[X[k%X.length],Y[Math.floor(k/X.length)]];
    const blocked=([x,y],[u,v]) => boxes.some(({l,r,t,b})=>
      Math.max(x,u)>l && Math.min(x,u)<r && Math.max(y,v)>t && Math.min(y,v)<b);
    function neighbors(k) {
      if(adjacency.has(k)) return adjacency.get(k);
      const [x,y]=pos(k), i=k%X.length, j=Math.floor(k/X.length), n=[];
      for(const [u,v] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]) {
        if(u<0||v<0||u>=X.length||v>=Y.length) continue;
        const id=index(u,v), q=pos(id);
        if(!blocked([x,y],q)) n.push([id,i===u?2:1,Math.abs(x-q[0])+Math.abs(y-q[1])]);
      }
      adjacency.set(k,n);
      return n;
    }
    function route(a,b) {
      const preferred=presetLead(a,b);
      if(preferred) return preferred;
      const [sx,sy]=exits[a], [tx,ty]=exits[b];
      const start=index(X.indexOf(sx),Y.indexOf(sy)), finish=index(X.indexOf(tx),Y.indexOf(ty));
      const open=[{k:start,dir:0,total:0,cost:0}], best=new Map();
      while(open.length) {
        open.sort((a,b)=>b.total-a.total);
        const step=open.pop();
        if(step.k===finish) {
          const path=[];
          for(let s=step;s;s=s.parent) {
            path.push(pos(s.k));
          }
          return save([ends[a],...path.reverse(),ends[b]]);
        }
        if(best.get(step.k*3+step.dir)<step.cost) continue;
        for(const [k,dir,len] of neighbors(step.k)) {
          const cost=step.cost+len+(step.dir && step.dir!==dir?39:0)+overlap(pos(step.k),pos(k),dir,a,b);
          if((best.get(k*3+dir)??Infinity)<=cost) continue;
          const [x,y]=pos(k);
          best.set(k*3+dir,cost);
          open.push({k,dir,cost,total:cost+Math.abs(tx-x)+Math.abs(ty-y),parent:step});
        }
      }
      return save([ends[a],exits[a],[sx,ty],exits[b],ends[b]]);
    }
    return route;
  }

  function wire([a,b], i, route, state) {
    const d=route(a,b), live=state.result, current=live?.flows[i] || 0;
    const hot = live?.fault?.route?.includes(i);
    const [color,other]=hot?["#ff583d"]:wireColors(a,b);
    // For a meter-to-meter lead keep the colour of each end, even on bent routes.
    const insulation=other?line(d,other,10,'class="jacket"')+
      line(d,color,10,'class="jacket" pathLength="100" stroke-dasharray="50 100"'):
      line(d,color,10,'class="jacket"');
    const dots = !live?.fault && current && state.motion ?
      line(d,"#fff8c8",6,`class="moving" stroke-dasharray="3 30" style="animation-duration:${.7/(.32+Math.abs(current)*4)}s;animation-direction:${current>0?"normal":"reverse"}"`) : "";
    const tag = name(a)+" と "+name(b)+" の導線を外す";
    return `<g data-wire="${i}" role="button" tabindex="0" aria-label="${tag}" data-flow="${current}" class="${hot?"hot":""}">
      <title>${tag}</title>
      ${line(d,"#081721",16,'class="under"')+insulation+line(d,"#ffffff4d",2,'transform="translate(0 -2)"')}
      ${dots + line(d,"transparent",27,'class="touch"')}
    </g>`;
  }
  function scene(board,state,prev) {
    const route=router(board);
    const leads=board.wires.map((w,i)=>wire(w,i,route,state)).join("");
    const components=[], posts=[];
    for (const item of board.parts) {
      const p=meter(item)?{...item,value:model.range(board,item.id)}:item;
      const socket=meter(p)?model.socket(board,p.id):null;
      if (p.kind!=="junction") {
        const [w,h]=bounds(p);
        const reading=state.result?.meters[p.id]?.reading;
        const display = p.kind==="battery" ? battery(p) : p.kind==="lamp" ?
          bulb(p,p.id===state.target,state.result?.bulbs[p.id]) :
          dial(p,reading,prev[p.id],state.result?.fault?.id===p.id,socket,state.showValues);
        const desc = ({amp:"電流計",volt:"電圧計",battery:"電池",lamp:"豆電球 "+p.id})[p.kind];
        components.push(`<g data-part="${p.id}" transform="translate(${p.x} ${p.y})" aria-label="${desc} ${fmt(p.id,p.value)}。ドラッグまたは矢印キーで移動"
          class="movable" role="button" tabindex="0">
          <title>${desc}をドラッグして移動${meter(p)?"。押して目盛りを拡大":""}</title>
          <rect class="selection" x="${-w}" y="${-h}" width="${2*w}" height="${2*h}" rx="14"
            fill="transparent" stroke="${state.selected===p.id?amp:"none"}" stroke-width="2.5" stroke-dasharray="6 6"/>
          ${display}
        </g>`);
      } else {
        components.push(`<g data-part="${p.id}" class="movable" role="button" tabindex="0"
          transform="translate(${p.x} ${p.y})" aria-label="分岐点を移動">
          ${rect(-22,-37,44,45,8,"#365165",state.selected===p.id?amp:"#8ea4ab")}
          ${line("M-11-30h22M-11-25h22","white",2)}
        </g>`);
      }
      for(const side of model.sides(p.id)) posts.push(post(p,side,state.start===p.id+side,socket===p.id+side));
    }
    return defs + leads + components.join("") + posts.join("") +
      '<path id="ghost" fill="none" stroke="#ffda7e" stroke-width="5" stroke-linecap="round" stroke-dasharray="8 7" pointer-events="none"/>';
  }
  function symbol(id) {
    const lamp=(x,y)=>circle(x,y,6,"var(--paper,white)","currentColor",1.6)+
      line(`M${x-4} ${y-4}l8 8m0-8-8 8`,"currentColor",1.4);
    const schematic = {
      single: ["M3 15h54",[[30,15]]],
      series: ["M3 15h54",[[18,15],[42,15]]],
      parallel:["M3 15h9V7h36v16H12v-8m36 0h9",[[30,7],[30,23]]],
      mixed:["M2 15h5V7h46v16H7v-8m46 0h5",[[21,7],[39,7],[30,23]]]
    }[id];
    let body;
    if(schematic) body=line(schematic[0],"currentColor",2)+schematic[1].map(([x,y])=>lamp(x,y)).join("");
    else if(id==="addL") body=circle(30,12,10,"#fff2c6","#8c6321",2)+line("M26 12l4 4 4-4m-8 11h8m-7 4h6","#705426",2);
    else if(id==="addJ") body=line("M8 16h44M30 3v13",ink,3)+circle(30,16,7,gold,ink,2);
    else if(id==="addP") body=rect(11,5,40,20,4,ink)+rect(12,5,13,20,2,"#c86b35")+label(18,19,"+",12)+label(43,19,"−",12);
    else {
      const isA=id==="addM";
      body=rect(9,1,42,28,4,ink)+rect(12,4,36,17,2,"#fff8df")+
        line("M17 13q13-13 26 0","#4c5c6a",1.6)+line("M30 18l7-11","#d13e32",2)+
        circle(15,25,2.4,"#ff7961")+[29,36,43].map(x=>circle(x,25,2.2,"#a4becd")).join("")+label(24,18,isA?"A":"V",8,ink);
    }
    return `<svg viewBox="0 0 60 30" aria-hidden="true">${body}</svg>`;
  }
  function enlarged(id,jack,reading,highlight=jack,selectable=false) {
    const max=model.jackValue(jack||id+"1"), theta=angle((reading||0)/max);
    const face=scaleFace(id,highlight, true,selectable);
    let art=rect(1,1,658,407,20,"#f5f4e9","#adbcc0",2)+face.art;
    for(let j=1;j<=3;j++){
      const token=id+j, active=jack===token, x=230+(j-1)*152;
      art+=rect(x-72,355,144,43,9,active?"#ffcf59":"#e0e5e4",active?"#81540a":"#adbcc0");
      art+=circle(x-51,376,12,ink,leads[token],4)+label(x-51,382,"−",19,"white");
      art+=label(x+13,384,fmt(id,model.jackValue(token)),23,ink);
    }
    art+='<g transform="translate(330 338)"><g class="needle" style="transform:rotate('+theta+'deg)">'+
      line("M0 0V-299","#bc291e",3.6,'opacity=".87"')+"</g></g>";
    art+=circle(330,338,10,ink,"#a8b3b8",2);
    art+=circle(66,377,17,"#b93426")+label(66,385,"＋",22,"white")+label(116,385,"共通",21,ink);
    return art+face.numerals+face.targets;
  }
  root.MeterDraw = { fmt, amount, unit, scale, divisions, rows, leads, wireColors, name, bounds, pinAt, meter, scene, symbol, enlarged };
})(globalThis);
