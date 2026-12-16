/* Orthogonal leads on a 900 × 504 board. The circuit solver only sees pin pairs.
   Layout coordinates and bends never alter the electrical graph. */
(function(root){
  "use strict";
  const margin=7, right=900-margin, bottom=504-margin;
  const limit=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const same=(a,b)=>a[0]===b[0] && a[1]===b[1];
  const direction=(a,b)=>a[1]===b[1]?1:2;
  const inside=(x,y,r)=>x>r.l && x<r.r && y>r.t && y<r.b;
  const distance=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
  const along=(s,a,b)=>s>Math.min(a,b) && s<Math.max(a,b);
  function equipment(board,D,tight) {
    const boxes=[], ports={};
    for(const p of board.parts) {
      const [w,h]=D.bounds(p), meter=D.meter(p), joint=p.kind==="junction";
      // Ports terminate on the very same contour that is used as an obstacle.
      // Rounding a lead exit independently can put it inside the next housing.
      const dx=tight?1:7, dy=tight?1:5;
      const l=Math.max(margin,p.x-w-dx),r=Math.min(right,p.x+w+dx);
      const t=Math.max(margin,p.y-(joint && !tight?37:h)-dy);
      const b=Math.min(bottom,p.y+h+(meter && !tight?9:dy));
      boxes.push({l,r,t,b,id:p.id});
      for(const side of root.MeterModel.sides(p.id)){
        const pin=p.id+side, point=D.pinAt(p,side), [x,y]=point;
        const gates=joint?[[x,t],[x,b],[l,y],[r,y]]:
          meter?[[x,b]]:[[side==="L"?l:r,y]];
        ports[pin]={point,gates};
      }
    }
    // Keep handles away from terminal hit areas so users can pick them up again.
    const keepOut=boxes.concat(Object.values(ports).map(({point:[x,y]})=>
      ({l:x-33,r:x+33,t:y-33,b:y+33})));
    return {boxes,ports,keepOut};
  }

  // Project a bend onto the nearest patch of free space. A covered bend moves
  // out of the way when an instrument is placed over it, without being lost.
  function project(point,boxes) {
    const x=limit(Math.round(point[0]),13,887),y=limit(Math.round(point[1]),13,491);
    const clear=(u,v)=>boxes.every(b=>!inside(u,v,b));
    if(clear(x,y)) return [x,y];
    const xs=[x,13,887], ys=[y,13,491];
    for(const {l,r,t,b} of boxes){xs.push(l,r);ys.push(t,b);}
    let best=Infinity, nearest;
    for(const u of xs)for(const v of ys){
      if(u<margin||u>right||v<margin||v>bottom)continue;
      const cost=(u-x)**2+(v-y)**2;
      if(cost<best && clear(u,v)){best=cost;nearest=[u,v];}
    }
    return nearest;
  }

  function track(a,b) {
    const dir=direction(a,b), k=dir-1;
    return {dir,axis:a[1-k],lo:Math.min(a[k],b[k]),hi:Math.max(a[k],b[k])};
  }
  function tracksOf(points) {
    const tracks=[];
    for(let i=1;i<points.length;i++)
      if(!same(points[i-1],points[i]))tracks.push(track(points[i-1],points[i]));
    return tracks;
  }
  function costOfTracks(a,b,dir,tracks) {
    const k=dir-1,axis=a[1-k], lo=Math.min(a[k],b[k]),hi=Math.max(a[k],b[k]);
    let cost=0;
    for(const s of tracks) {
      if(s.dir===dir) {
        const gap=Math.abs(s.axis-axis);
        if(gap>=21)continue;
        const length=Math.min(hi,s.hi)-Math.max(lo,s.lo);
        if(length>0)cost+=length*(gap<12?20:gap<16?7:1.8);
      } else if(s.axis>lo && s.axis<=hi && axis>s.lo && axis<s.hi) {
        cost+=52;
      }
    }
    return cost;
  }
  function push(queue,item){
    let i=queue.length;
    while(i>0){
      const p=(i-1)>>1;
      if(queue[p].f<=item.f)break;
      queue[i]=queue[p];i=p;
    }
    queue[i]=item;
  }
  function pop(queue){
    const top=queue[0],last=queue.pop();
    if(queue.length){
      let i=0,j=1;
      while(j<queue.length){
        if(j+1<queue.length && queue[j+1].f<queue[j].f)j++;
        if(queue[j].f>=last.f)break;
        queue[i]=queue[j];i=j;j=2*i+1;
      }
      queue[i]=last;
    }
    return top;
  }

  // All obstacle edges are grid coordinates. Testing the midpoint of an
  // adjacent edge and its ends is therefore sufficient, including a narrow gap.
  function grid(boxes,ports,stops) {
    const xs=new Set([margin,31,300,450,600,869,right]);
    const ys=new Set([margin,31,184,252,320,473,bottom]);
    const add=([x,y])=>{xs.add(x);ys.add(y);};
    for(const {l,r,t,b} of boxes){
      xs.add(l).add(r).add(Math.max(margin,l-25)).add(Math.min(right,r+25));
      ys.add(t).add(b).add(Math.max(margin,t-25)).add(Math.min(bottom,b+25));
    }
    for(const {gates} of Object.values(ports))gates.forEach(add);
    for(const group of stops)group.forEach(add);
    const X=[...xs].sort((a,b)=>a-b),Y=[...ys].sort((a,b)=>a-b);
    const w=X.length,n=w*Y.length;
    const index=([x,y])=>X.indexOf(x)+w*Y.indexOf(y);
    const pos=Array.from({length:n},(_,i)=>[X[i%w],Y[Math.floor(i/w)]]);
    const graph=new Array(n);
    function neighbors(i) {
      if(graph[i])return graph[i];
      const [x,y]=pos[i],edges=[];
      for(const j of [i-1,i+1,i-w,i+w]){
        if(j<0 || j>=n)continue;
        const [u,v]=pos[j];
        if(x!==u && y!==v)continue;
        if(boxes.some(r=>inside((x+u)/2,(y+v)/2,r)||inside(u,v,r)))continue;
        edges.push([j,x===u?2:1,Math.abs(u-x)+Math.abs(v-y)]);
      }
      return graph[i]=edges;
    }

    // Each search state includes the incoming direction. A straight route,
    // an extra turn and two leads on top of one another have different costs.
    return function path(start,finish,tracks,preferredIn,preferredOut) {
      const pending=[], best=new Float64Array(n*3);
      best.fill(Infinity);
      const goals=new Set(finish.gates.map(index));
      const estimate=p=>distance(p,finish.point);
      for(const gate of start.gates){
        if(boxes.some(r=>inside(...gate,r)))continue;
        const i=index(gate), cost=distance(start.point,gate);
        const axis=cost?direction(start.point,gate):preferredIn;
        best[i*3+axis]=cost;push(pending,{i,axis,cost,f:cost+estimate(gate)});
      }
      let answer,limitCost=Infinity;
      while(pending.length) {
        const cur=pop(pending);
        if(cur.f>=limitCost)break;
        if(cur.cost>best[cur.i*3+cur.axis])continue;
        const p=pos[cur.i];
        if(goals.has(cur.i)){
          const end=same(p,finish.point)?preferredOut:direction(p,finish.point);
          const total=cur.f+(end && cur.axis && end!==cur.axis?26:0);
          if(total<limitCost){answer=cur;limitCost=total;}
          continue;
        }
        for(const [j,axis,length] of neighbors(cur.i)){
          if(j===cur.prev?.i)continue;
          const key=j*3+axis;
          let cost=cur.cost+length+(cur.axis && cur.axis!==axis?32:0);
          if(cost>=best[key])continue;
          cost+=costOfTracks(p,pos[j],axis,tracks);
          if(cost>=best[key])continue;
          best[key]=cost;
          push(pending,{i:j,axis,cost,f:cost+estimate(pos[j]),prev:cur});
        }
      }
      if(!answer)return null;
      const result=[];
      for(let cur=answer;cur;cur=cur.prev)result.push(pos[cur.i]);
      return result.reverse();
    };
  }

  function simplify(points,protectedPoints) {
    const out=[];
    for(const p of points) {
      const a=out.at(-2),b=out.at(-1);
      if(b && same(b,p))continue;
      if(a && !protectedPoints.has(b) && direction(a,b)===direction(b,p) &&
        (along(b[0],a[0],p[0])||along(b[1],a[1],p[1])))out.pop();
      out.push(p);
    }
    return out;
  }
  const fmt=x=>String(Math.round(x*1000)/1000);
  const pair=p=>fmt(p[0])+","+fmt(p[1]);
  const toward=(p,q,r)=>{
    const f=r/(distance(p,q)||1);
    return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
  };

  // A small bridge marks a crossing, never a connection. Where a bridge would
  // touch a component, a contrasting casing still separates the two wires.
  function draw(points,knots,earlier,boxes){
    let d="M"+pair(points[0]), bridges=0;
    const radii=points.map((p,i)=>{
      if(!i||i===points.length-1||knots.some(q=>same(q,p)))return 0;
      const a=points[i-1],b=points[i+1];
      if(direction(a,p)===direction(p,b))return 0;
      // Keep a rounded turn outside the actual chassis, even at tight corners.
      return Math.min(14,distance(a,p)*.4,distance(p,b)*.4);
    });
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],k=direction(a,b)-1,sign=Math.sign(b[k]-a[k]);
      const start=toward(a,b,radii[i-1]),end=toward(b,a,radii[i]);
      let previous=start[k];
      const crossings=earlier.filter(s=>s.dir!==k+1 && along(a[1-k],s.lo,s.hi) &&
        along(s.axis,start[k],end[k])).map(s=>s.axis).sort((x,y)=>sign*(x-y));
      for(const n of crossings){
        if(Math.abs(n-previous)<17 || Math.abs(n-end[k])<17)continue;
        const at=(u,v)=>k===0?[n+u*sign,a[1]+v]:[a[0]+v,n+u*sign];
        const [x,y]=at(0,0);
        if(x<22||y<22||x>878||y>482||boxes.some(r=>x>r.l-18&&x<r.r+18&&y>r.t-18&&y<r.b+18))continue;
        const arc=k?1:-1;
        d+="L"+pair(at(-16,0))+"C"+pair(at(-13,0))+" "+pair(at(-12,14*arc))+" "+pair(at(0,14*arc))+
           "S"+pair(at(13,0))+" "+pair(at(16,0));
        previous=n+sign*16;bridges++;
      }
      d+="L"+pair(end);
      if(radii[i])d+="Q"+pair(b)+" "+pair(toward(b,points[i+1],radii[i]));
    }
    return {d,bridges};
  }

  function routeBoard(board,D,tight=false){
    const {boxes,ports,keepOut}=equipment(board,D,tight);
    const stops=board.wires.map((_,i)=>(board.bends?.[i]||[]).map(p=>project(p,keepOut)));
    const path=grid(boxes,ports,stops), tracks=[], routes=[];
    for(const [i,[a,b]] of board.wires.entries()){
      const knots=stops[i],sections=[],raw=[],occupied=tracks.slice();
      const waypoints=[ports[a],...knots.map(point=>({point,gates:[point]})),ports[b]];
      for(let j=1;j<waypoints.length;j++){
        const from=waypoints[j-1],to=waypoints[j];
        const piece=path(from,to,occupied,board.bends?.[i]?.[j-2]?.[2]||0,board.bends?.[i]?.[j-1]?.[2]||0);
        if(!piece){
          if(!tight)return routeBoard(board,D,true);
          throw new Error("導線が通る空間がありません。");
        }
        const part=simplify([from.point,...piece,to.point],new Set());
        // Grid nodes have the same position as a user bend, but are distinct
        // arrays. Preserve the bend itself when combining collinear sections.
        part[0]=from.point;
        if(part.length>1)part[part.length-1]=to.point;
        sections.push(part);
        occupied.push(...tracksOf(part));
        raw.push(...part);
      }
      const points=simplify(raw,new Set(knots));
      const drawing=draw(points,knots,tracks,boxes);
      routes.push({...drawing,points,sections,knots});
      tracks.push(...tracksOf(points));
    }
    return routes;
  }

  // Insert at the grabbed section, not at the end of the wire. A second drag
  // on the same handle moves that bend instead of adding another one.
  function grab(route,x,y) {
    let best=Infinity, result;
    for(const [slot,points] of route.sections.entries()){
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i];
        const u=limit(x,Math.min(a[0],b[0]),Math.max(a[0],b[0]));
        const v=limit(y,Math.min(a[1],b[1]),Math.max(a[1],b[1]));
        const cost=(x-u)**2+(y-v)**2;
        if(cost<best){best=cost;result={slot,axis:direction(a,b),point:[u,v]};}
      }
    }
    return result;
  }
  root.MeterRouting={routeBoard,grab,project,equipment};
})(window);
