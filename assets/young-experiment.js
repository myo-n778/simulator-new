(function(){
  const root=document.querySelector('[data-young-experiment]');if(!root)return;
  document.title='ヤングの実験';window.PhysicsSimShell?.create({title:document.title,subtitle:'波の干渉・回折'});
  const initial={sourceDistance:.8,slitGap:.25,screen:2,index:1,wavelength:550,order:1,playback:1,showAntinodes:true};
  const state={...initial,time:0,playing:true};
  const colors={red:[650,'#ff4b4b'],green:[530,'#43d976'],blue:[460,'#559dff']};
  root.innerHTML=`<div class="interference-app"><div class="interference-layout"><aside class="interference-panel"><h1>ヤングの実験</h1><p class="interference-lead">点光源からの球面波が二重スリットを通り、二つの球面波として重なってスクリーンに干渉縞をつくります。</p><div class="interference-controls">${field('sourceDistance','光源からスリットまで S','m',.1,2,.1)}${field('slitGap','二重スリット間隔 d','mm',.05,1,.05)}${field('screen','スクリーンまで L','m',.5,5,.1)}${field('index','媒質の屈折率 n','',1,1.8,.01)}${field('wavelength','基準波長 λ₀','nm',380,700,5)}${field('order','代表明線の次数 m','',-5,5,1)}${field('playback','再生倍率','×',.25,3,.25)}<div class="color-checks" aria-label="表示する光"><label><input type="checkbox" data-color="red" checked>赤 650 nm</label><label><input type="checkbox" data-color="green" checked>緑 530 nm</label><label><input type="checkbox" data-color="blue">青 460 nm</label></div><div class="color-checks"><label><input type="checkbox" data-antinodes checked>腹線を表示</label></div><div class="interference-actions"><button data-act="play">一時停止</button><button data-act="step">0.1秒進む</button><button data-act="reset">リセット</button></div></div><p class="interference-note">P は初期状態で一次明線（m = +1）です。S・d・L・λ₀・n または m を変えると、明線上の P も移動します。</p></aside><main class="interference-stage"><header class="interference-stage-head"><div><h2>球面波と代表観測点への光路</h2><p>実線は P に届く二つの光路、破線は点光源から各スリットまでの経路です。</p></div><div class="interference-readout" data-readout></div></header><div class="interference-canvas-wrap"><canvas class="interference-canvas" aria-label="ヤングの実験の球面波と光路差"></canvas></div><div class="interference-info"><section><h3>明暗・光路差</h3><p data-explain></p></section><section><h3>読み方</h3><p>光源から二重スリットまでは同位相です。P は選んだ次数 m の明線に置かれます。複数色の縞とは別に、P・m・Δx・腹線は基準波長 λ₀ で計算します。</p></section><details><summary>光路差の導出と強め合いの条件</summary><p>二つのスリットから P までの距離を r₁、r₂ とすると、光路差は Δ = r₂ − r₁ です。スリット間隔を d、角度を θ とすると Δ = d sinθ。スクリーン中心からの位置を x、距離を L とし小角なら sinθ ≒ tanθ ≒ x/L なので、Δ ≒ dx/L です。強め合いは Δ = mλ（m = 0, ±1, ±2, …）。よって xₘ = mLλ/d、明線間隔 Δx = Lλ/d。腹線は Δ = mλ を満たす点の軌跡です。媒質中の波長は λ = λ₀/n です。</p></details></div></main></div></div>`;
  function field(key,label,unit,min,max,step){return `<div class="interference-field"><label>${label}<output data-out="${key}"></output></label><input aria-label="${label}" data-key="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${initial[key]}"></div>`}
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),inputs=[...root.querySelectorAll('[data-key]')],antinodes=root.querySelector('[data-antinodes]');
  const chosen=()=>[...root.querySelectorAll('[data-color]:checked')].map(x=>colors[x.dataset.color]);
  const fmt=(v,k)=>Number(v).toFixed(k==='index'?2:k==='slitGap'||k==='playback'?2:k==='sourceDistance'||k==='screen'?1:0).replace(/\.00$/,'').replace(/(\.\d)0$/,'$1');
  function sync(){inputs.forEach(i=>{const k=i.dataset.key;i.value=state[k];const unit={sourceDistance:' m',slitGap:' mm',screen:' m',index:'',wavelength:' nm',order:'',playback:' ×'}[k];root.querySelector(`[data-out="${k}"]`).textContent=(k==='order'?(state[k]>0?'+':'')+state[k]:fmt(state[k],k))+unit})}
  function setInput(i){state[i.dataset.key]=+i.value;sync();draw()}inputs.forEach(i=>{i.addEventListener('input',()=>setInput(i));i.addEventListener('change',()=>setInput(i))});root.querySelectorAll('[data-color]').forEach(i=>i.addEventListener('change',draw));antinodes.addEventListener('change',()=>{state.showAntinodes=antinodes.checked;draw()});
  root.querySelector('[data-act="play"]').onclick=e=>{state.playing=!state.playing;e.currentTarget.textContent=state.playing?'一時停止':'再生'};root.querySelector('[data-act="step"]').onclick=()=>{state.playing=false;root.querySelector('[data-act="play"]').textContent='再生';state.time+=.1;draw()};root.querySelector('[data-act="reset"]').onclick=()=>{Object.assign(state,initial,{time:0,playing:true});root.querySelectorAll('[data-color]').forEach(i=>i.checked=i.dataset.color!=='blue');antinodes.checked=true;root.querySelector('[data-act="play"]').textContent='一時停止';sync();draw()};
  function resize(){const r=canvas.getBoundingClientRect(),q=devicePixelRatio||1;const w=Math.floor(r.width*q),h=Math.floor(r.height*q);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.setTransform(q,0,0,q,0,0);return{w:r.width,h:r.height}}function line(a,b,c,d,col='#b8cce2',width=1,dash=[]){ctx.save();ctx.setLineDash(dash);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();ctx.restore()}function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}function text(s,x,y,c='#e8f4ff',align='left'){ctx.fillStyle=c;ctx.font='700 12px system-ui';ctx.textAlign=align;ctx.fillText(s,x,y)}
  function circleWave(p,period,col,alpha,clip){ctx.save();if(clip)clip();ctx.globalAlpha=alpha;ctx.strokeStyle=col;ctx.lineWidth=1;const shift=(state.time*42)%period;for(let r=10;r<1100;r+=period){ctx.beginPath();ctx.arc(p.x,p.y,r+shift,0,Math.PI*2);ctx.stroke()}ctx.restore()}
  function draw(){const{w,h}=resize(),m=20,mid=h*.5,total=state.sourceDistance+state.screen,source={x:m,y:mid},slitX=m+(w-m*2)*state.sourceDistance/total,screenX=w-m;const gap=10+(state.slitGap-.05)/.95*52,up={x:slitX,y:mid-gap/2},down={x:slitX,y:mid+gap/2},wavePeriod=18+(state.wavelength-380)/320*28,display=chosen();const sourceClip=()=>{ctx.beginPath();ctx.rect(m,m,slitX-m-3,h-m*2);ctx.clip()};ctx.fillStyle='#06111d';ctx.fillRect(0,0,w,h);
    circleWave(source,wavePeriod,'#bfe9ff',.42,sourceClip);dot(source.x,source.y,7,'#fff');text('点光源',source.x,source.y-15,'#dff6ff','center');
    display.forEach(([,c])=>{const clip=()=>{ctx.beginPath();ctx.rect(slitX+4,m,screenX-slitX-4,h-m*2);ctx.clip()};circleWave(up,wavePeriod,c,.13,clip);circleWave(down,wavePeriod,c,.13,clip)});
    line(slitX,m,slitX,up.y-5,'#e3eef9',5);line(slitX,up.y+5,slitX,down.y-5,'#e3eef9',5);line(slitX,down.y+5,slitX,h-m,'#e3eef9',5);dot(up.x,up.y,3,'#ffe471');dot(down.x,down.y,3,'#ffe471');text('二重スリット',Math.min(w-116,Math.max(43,slitX)),h-7,'#dbeafe','center');line(screenX,m,screenX,h-m,'#f4f8ff',3);text('スクリーン',w-5,h-7,'#dbeafe','right');
    const d=state.slitGap*1e-3,L=state.screen,lambda=state.wavelength*1e-9/state.index,fringeGap=L*lambda/d,pointX=state.order*fringeGap,yRange=Math.max(.018,Math.abs(pointX)*1.22+fringeGap*.8),pointXmm=pointX*1e3,pointY=mid-pointX/yRange*(h*.42),P={x:screenX,y:pointY};
    // x = 0 is the central bright fringe.  Label every visible bright fringe
    // by its integer order m, using x_m = m L lambda / d.
    const maxOrder=Math.max(0,Math.floor(yRange/fringeGap));
    if(state.showAntinodes){
      ctx.save();
      ctx.setLineDash([5,5]);
      ctx.strokeStyle='rgba(231,157,255,.76)';
      ctx.lineWidth=1.4;
      for(let bright=-maxOrder;bright<=maxOrder;bright++){
        const c=bright*lambda,a=d/2,denom=a*a-(c/2)*(c/2);
        if(bright!==0 && denom<=0) continue;
        ctx.beginPath();
        for(let px=slitX+4;px<=screenX;px+=3){
          const X=L*(px-slitX)/(screenX-slitX);
          const yy=bright===0?0:Math.sign(c)*Math.abs(c)/2*Math.sqrt(1+X*X/denom);
          const py=mid-yy/yRange*(h*.42);
          if(px===slitX+4) ctx.moveTo(px,py); else ctx.lineTo(px,py);
        }
        ctx.stroke();
      }
      ctx.restore();
      text("腹線（Δ = mλ）",Math.min(slitX+12,screenX-154),m+10,'#efb4ff');
    }
    line(source.x,source.y,up.x,up.y,'rgba(191,233,255,.72)',1,[5,4]);
    line(source.x,source.y,down.x,down.y,'rgba(191,233,255,.72)',1,[5,4]);
    line(up.x,up.y,P.x,P.y,'#ffcb55',2);
    line(down.x,down.y,P.x,P.y,'#79d4ff',2);
    // Label the observed order and the central fringe first, then fill the free rows.
    const rows=[];
    const orders=Array.from({length:2*maxOrder+1},(_,i)=>i-maxOrder);
    const minStep=17*yRange/(fringeGap*h*.42);
    const step=[1,2,5,10,20,50,100].find(x=>x>=minStep)||100;
    const rank=m=>m===state.order?-2:m===0?-1:Math.abs(m);
    for(const order of orders.sort((a,b)=>rank(a)-rank(b))){
      const py=mid-order*fringeGap/yRange*(h*.42);
      line(screenX-8,py,screenX+4,py,'#eef7ff');
      if((order!==state.order && order%step!==0) || rows.some(y=>Math.abs(y-py)<17)) continue;
      rows.push(py);
      const selected=order===state.order;
      const label=(selected?"P  ":"")+"m="+(order>0?"+":"")+order+(order===0?"   x = 0":"");
      const left=screenX-13-ctx.measureText(label).width;
      ctx.fillStyle="#06111dde";
      ctx.fillRect(left-3,py-8,screenX-left-8,16);
      text(label,screenX-13,py+4,selected?'#ffde71':order===0?'#fff':'#b9d8f2','right');
    }
    const y=pointX,r1=Math.hypot(L,y-d/2),r2=Math.hypot(L,y+d/2),delta=r2-r1,pOrder=delta/lambda,colorList=display.length?display:[[state.wavelength,'#dff6ff']];for(let py=m;py<h-m;py+=2){const yy=(mid-py)/(h*.42)*yRange,ra=Math.hypot(L,yy-d/2),rb=Math.hypot(L,yy+d/2);let rgb=[0,0,0];colorList.forEach(([nm,c])=>{const lam=nm*1e-9/state.index,I=.5+.5*Math.cos(2*Math.PI*(rb-ra)/lam),q=c.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));rgb=rgb.map((v,i)=>Math.min(255,v+q[i]*I*.9))});ctx.fillStyle=`rgb(${rgb.join(',')})`;ctx.fillRect(screenX-3,py,18,2)}
    dot(P.x,P.y,6,"#06111d"); dot(P.x,P.y,4,"#ffde71");
    const theta=Math.atan2(y,L)*180/Math.PI;root.querySelector('[data-readout]').innerHTML=`P: m = ${state.order>0?'+':''}${state.order}, x = ${pointXmm>0?'+':''}${pointXmm.toFixed(2)} mm<br>明線間隔 Δx = ${(fringeGap*1e3).toFixed(2)} mm`;root.querySelector('[data-explain]').textContent=`中心を x = 0（m = 0）とします。基準波長 λ₀ に対する強め合いは Δ = mλ。したがって P は xₘ = mΔx = ${(pointXmm).toFixed(2)} mm に置かれます（Δx = Lλ/d = ${(fringeGap*1e3).toFixed(2)} mm）。厳密な距離では r₁ = ${r1.toFixed(4)} m、r₂ = ${r2.toFixed(4)} m、Δ = ${(delta*1e6).toFixed(3)} μm、Δ/λ = ${pOrder.toFixed(3)}（θ = ${theta.toFixed(2)}°）です。`;}
  let last=performance.now();function loop(now){const dt=(now-last)/1000;last=now;if(state.playing){state.time+=Math.min(dt,.1)*state.playback;draw()}requestAnimationFrame(loop)}sync();draw();requestAnimationFrame(loop);new ResizeObserver(draw).observe(canvas);
})();
