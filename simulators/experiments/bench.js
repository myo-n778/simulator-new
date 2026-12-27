(function startBench() {
  'use strict';
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',startBench,{once:true});
    return
  }
  if(document.documentElement.dataset.labFailed)return;
  const $=id=>document.getElementById(id);
  function el(name,txt,cls){
    const n=document.createElement(name);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n
  }
  function button(txt,fn){const b=el('button',txt);b.type='button';b.onclick=fn;return b}
  const {defs,setup,clamp,fmt,Draw,min,max,round,PI,abs,tau,ink,blue,muted,gold}=Lab;
  const catalog=window.PhysicsCatalog, items=window.Experiments, query=new URLSearchParams(location.search);
  const id=catalog.experimentNumber(query.get('id')||'M01');
  const meta=items.find(x=>x.id===id), def=defs[id];
  if(!meta||!def){
    $('question').textContent='指定の実験が見つかりません。一覧から教材を選んでください。';
    $('scene').hidden=true;$('controls').hidden=true;$('choose').onclick=()=>location.assign('../../index.html');return
  }
  const route=x=>catalog.localURL('simulators/experiments/index.html?id='+x.id), code=x=>'exp-'+x.id.toLowerCase();
  const dataId=code(meta),motion=!!def.len, angle=()=>({yaw:def.yaw??-.57,pitch:def.pitch??.4});
  const canvas=$('scene'),ctx=canvas.getContext('2d'),cam=angle();
  const d=new Draw(ctx,{camera:cam}),defaults=setup(def),s={...defaults}, controls=def.controls.filter(x=>x.key);
  const refs={},rows=[],redraws=[];
  let t=0,lastFrame=0,rate=1,playing=false,mode=0,model,raf=0;
  let zoom=1,dx=0,dy=0,quizDone=false,examValues=null,manualRead=true,runId=1,retained=null;
  let correctTimer,toastTimer,schema=[],noAuto=false;
  const op=arg=>typeof arg==='function'?arg(s,t,u):arg;
  const duration=()=>max(.000001,op(def.len)||1);
  // len は有限の実験では終点、連続運動では初めに表示する時刻の幅。
  // 計算・記録用の t は折り返さず、時間バーの範囲を必要なときだけ延長する。
  const continuous=()=>!!op(def.continuous);
  const atEnd=()=>motion&&!continuous()&&t>=duration()-1e-9;
  const precision=()=>max(def.precision??2,Math.ceil(-Math.log10(pace()/20)));
  const pace=()=>op(def.pace)??1;
  let span=0, measuring=false;
  function setSpan(){
    const base=duration();
    if(!continuous()||!span)span=base;
    if(t>span)span=base*Math.ceil(t/base);
  }
  function jumpTo(time){
    span=0;
    apply({},time,false);
  }
  const second=def.timeUnit||'s';
  const u={
    get t(){return t},get playing(){return playing},get run(){return runId},get duration(){return duration()},get continuous(){return continuous()},get span(){return span},
    get model(){return model},get mode(){return mode},s,data:{},cam,
    set:(patch,time,play)=>apply(patch,time,play),
    at:(time,play=false)=>apply({},time,play),play:()=>start(true),
    toast,render:()=>paint(),record:()=>record(),newRun:()=>{runId++;paint()}
  };
  function toast(txt){clearTimeout(toastTimer);$('toast').hidden=false;$('toast').textContent=txt;toastTimer=setTimeout(()=>$('toast').hidden=true,2100)}
  function readyState(){
    Object.assign(s,defaults);u.data={};runId++;
    if(def.init)def.init(s,u);
    if(def.adjust)def.adjust(s,null,u);
  }
  function clean(v,x){
    if(!Number.isFinite(v))return x.init;
    if(x.type==='choice')return clamp(round(v),0,x.options.length-1);
    const snapped=x.lo+x.step*round((v-x.lo)/x.step);
    return +clamp(snapped,x.lo,x.hi).toPrecision(12)
  }
  function apply(patch={},time,play){
    const prev={...s}, keys=Object.keys(patch), oldEnd=atEnd();
    for(const key of keys){const x=controls.find(c=>c.key===key);if(x)s[key]=clean(patch[key],x)}
    if(def.adjust&&keys.length)def.adjust(s,keys.length===1?keys[0]:null,u,prev);
    if(typeof time==='function')time=time(s,u);
    if(time!=null)t=max(0,time);
    else if(motion&&keys.length&&(def.restart===true||(oldEnd&&def.restart!==false)))t=0;
    if(!continuous())t=min(t,duration());
    if(keys.length)span=0;
    if(play!=null){playing=motion&&play;lastFrame=0}
    if(play!=null||keys.length)measuring=false;
    if(def.idle?.(s,u)||atEnd())playing=false;
    if(mode===3&&(keys.length||time!=null))resetQuestion();
    updateControls();paint();if(playing)schedule()
  }
  function start(v){
    if(!motion||def.idle?.(s,u))return;
    if(v&&mode===3)resetQuestion();
    if(v&&atEnd()){t=0;runId++}
    playing=v;lastFrame=0;paint();if(v)schedule();
  }
  function schedule(){if(!raf&&playing&&!document.hidden)raf=requestAnimationFrame(frame)}
  function frame(now){
    raf=0;if(!playing||document.hidden)return;
    const step=lastFrame?min((now-lastFrame)/1000,.08):0;lastFrame=now;
    const end=duration();t+=step*pace()*rate;
    if(t>=end&&(!continuous()||measuring)){t=end;playing=false;measuring=false}
    paint();schedule()
  }
  function resize(){
    const ratio=clamp(window.devicePixelRatio||1,1,2.5);
    const w=max(900,min(2900,round(canvas.clientWidth*ratio)));
    if(canvas.width!==w){canvas.width=w;canvas.height=round(w*486/900)}
    if(model)paint()
  }
  function setMetric(parent,v){
    while(parent.childElementCount>v.length)parent.lastElementChild.remove();
    v.forEach(([name,value,unit='',digits=2],i)=>{
      let cell=parent.children[i];
      if(!cell){cell=el('div');cell.append(el('span'),el('b'));parent.append(cell)}
      const label=cell.firstChild,node=cell.lastChild;
      if(label.textContent!==name)label.textContent=name;
      const txt=d.hidden?'？':fmt(value,digits),suffix=unit&&(d.hidden||Number.isFinite(value))?unit:'';
      if(node.dataset.value!==txt+' '+suffix){
        node.replaceChildren(document.createTextNode(txt));if(suffix)node.append(el('small',suffix));node.dataset.value=txt+' '+suffix
      }
    })
  }
  function paint(){
    model=def.run(s,t,u);
    d.hidden=!$('read').checked;d.vectors=$('vec').checked;d.trace=$('trace').checked;
    d.showTicks=!!def.showTicks;
    const k=canvas.width/900;
    ctx.setTransform(k,0,0,canvas.height/486,0,0);
    d.clear();d.save(()=>{
      ctx.translate(450+dx,243+dy);ctx.scale(zoom,zoom);ctx.translate(-450,-243);
      if(zoom<1){ctx.beginPath();ctx.rect(0,0,900,486);ctx.clip()}
      model.draw(d,u);
    });
    setMetric($('metrics'),model.v);
    if(retained)compareReadout();
    const msg=d.hidden?(mode===2?'先に結果を予想してから、条件を変えて確かめましょう。':mode===3?'図と設定条件を手がかりに計算し、答えを入力しましょう。':'測定値を伏せています。図を見て変化を読み取りましょう。'):(model.status||meta.see);
    if($('status').textContent!==msg)$('status').textContent=msg;
    if(motion){
      const idle=!!def.idle?.(s,u);
      $('clock').hidden=idle;
      $('sampleTime').hidden=idle||!(def.start>0);
      setSpan();
      const labelTime=fmt(t,precision())+' '+second;
      $('seek').value=round(t/span*1000);
      $('seek').setAttribute('aria-valuetext',labelTime);
      $('seek').title='時刻を指定　0 〜 '+fmt(span,precision())+' '+second;
      $('time').textContent=labelTime;
      $('time').title='実験の時刻 ／ 通常再生で1秒間に '+fmt(pace(),5)+' '+second+' 進みます';
      $('runMode').textContent=measuring?'10往復で停止':continuous()?'連続':atEnd()?'終了':'終点で停止';
      const label=playing?'一時停止':atEnd()?'再実験':'再生';
      if($('play').textContent!==label)$('play').textContent=label;
      $('step').disabled=atEnd();
    }
    const hint=(meta.three?'ドラッグで回転':'')+(def.hint?(meta.three?' ・ ':'')+def.hint:'')||((d.hits.length?'点線の部分をドラッグ':'')||(motion&&pace()!==1?'通常再生の1秒で '+fmt(pace(),5)+' '+second+' 進みます':''));
    const str=zoom > 1&&!meta.three?'拡大中は余白をドラッグして移動':hint;
    if($('drag').textContent!==str)$('drag').textContent=str;
    if(mode===3&&!quizDone)syncExam();
    if(mode>=2){
      $('read').disabled=!quizDone;
      if($('retry')){$('retry').hidden=!quizDone;$('retry').previousElementSibling.hidden=quizDone}
      const ref=mode===3&&refs[Lab.exercise.hidden[id]];
      if(ref)ref.group.hidden=!quizDone;
    }
    for(const fn of redraws)fn();
  }
  function buildControls(){
    for(const x of def.controls){
      if(x.type==='action'){
        const b=button(x.name,()=>{x.fn(s,u);updateControls();paint()});$('buttons').append(b);continue;
      }
      const group=el('div',null,'control');group.dataset.key=x.key;refs[x.key]={group};
      const ref=refs[x.key],key=x.key,uid='opt-'+key;
      if(x.type==='range'){
        const lbl=el('div',null,'line label'),name=el('label',x.name);name.htmlFor=uid;
        const n=el('input'),r=el('input'),pair=el('div',null,'value');
        r.type='range';r.id=uid;n.type='number';n.setAttribute('aria-label',x.name+'を数値で入力');
        for(const a of [r,n]){a.min=x.lo;a.max=x.hi;a.step=x.step}
        r.oninput=()=>apply({[key]:+r.value});
        n.onchange=()=>{if(n.value!==''&&Number.isFinite(n.valueAsNumber))apply({[key]:n.valueAsNumber});n.value=s[key]};
        n.onkeydown=e=>{if(e.key==='Enter')n.blur()};
        r.setAttribute('aria-label',x.name);pair.append(n,document.createTextNode(x.unit));lbl.append(name,pair);group.append(lbl,r);
        Object.assign(ref,{n,r})
      }else{
        const label=el('div',x.name,'label');label.id=uid;const box=el('div',null,'choices');
        box.setAttribute('role','group');box.setAttribute('aria-labelledby',uid);
        x.options.forEach((text,i)=>box.append(button(text,()=>{if(s[key]!==i){apply({[key]:i});def.onControl?.(s,key,u)}else if(def.onRepeat)def.onRepeat(s,key,u)})));
        group.append(label,box);ref.box=box
      }
      $('inputs').append(group)
    }
    for(const [name,patch,time,play,stopAtEnd] of def.presets||[]){
      const b=button(name,()=>{
        if(typeof patch==='function'){patch(s,u);updateControls();paint();return}
        span=0;
        apply(patch,time??(motion?0:undefined),play??(motion&&time==null));
        if(stopAtEnd&&playing){measuring=true;paint()}
      });
      $('examples').append(b)
    }
    $('presets').hidden=!$('examples').childElementCount;
    $('display').querySelectorAll('label')[1].hidden=!def.vec;
    $('display').querySelectorAll('label')[2].hidden=!def.trace;
    $('clock').hidden=!motion;$('camera').hidden=!meta.three;
    $('vec').onchange=$('trace').onchange=()=>paint();
    $('read').onchange=()=>{manualRead=$('read').checked;if(!manualRead&&retained&&!retained.masked)clearCompare();resize();paint()};
    $('play').onclick=()=>start(!playing);$('rewind').onclick=()=>jumpTo(0);
    $('sampleTime').onclick=()=>jumpTo(min(def.start,duration()));
    $('step').onclick=()=>apply({},t+(op(def.step)??duration()/160),false);
    $('seek').oninput=()=>apply({},span*Number($('seek').value)/1000,false);
    $('speed').onchange=()=>rate=Number($('speed').value);
    $('reset').onclick=()=>{
      t=0;span=0;lastFrame=0;playing=false;measuring=false;readyState();rate=1;$('speed').value='1';
      $('vec').checked=$('trace').checked=true;manualRead=true;
      clearCompare();resetView();setMode(mode,false);updateControls();paint();
    };
    updateControls();
  }
  function updateControls(){
    for(const [key,ref] of Object.entries(refs)){
      if(ref.r){ref.r.value=s[key];if(document.activeElement!==ref.n)ref.n.value=s[key]}
      else Array.from(ref.box.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(s[key]===i)));
      const disable=!!def.disable?.(s,key,u);
      ref.group.querySelectorAll('button,input').forEach(x=>x.disabled=disable);
      ref.group.style.opacity=disable?'.56':'';
    }
  }
  function compareReadout(){
    const stamp=time=>motion?'　'+fmt(time,precision())+' '+second:'';
    const now='現在'+stamp(t);
    if($('live').firstElementChild.textContent!==now)$('live').firstElementChild.textContent=now;
    const box=$('changes');
    const changes=[];
    for(const x of controls){
      if(s[x.key]===retained.s[x.key]||refs[x.key]?.group.hidden)continue;
      const show=v=>x.type==='choice'?x.options[v]:String(v)+(x.unit?' '+x.unit:'');
      changes.push(x.name+'　'+show(retained.s[x.key])+' → '+show(s[x.key]))
    }
    const key=changes.join('|');
    if(key!==retained.key){
      retained.key=key;
      box.replaceChildren(...changes.map(change=>el('span',change)));
      box.hidden=!changes.length;
    }
    const cells=$('metrics').children,old=$('was').children;
    for(let i=0;i<cells.length;i++){
      const changed=!d.hidden&&!retained.masked&&cells[i].lastChild.dataset.value!==old[i]?.lastChild.dataset.value;
      if(cells[i].classList.contains('different')!==changed)cells[i].classList.toggle('different',changed)
    }
  }
  function clearCompare(){
    if(retained){
      $('clock').after($('metrics'));$('changes').hidden=true;
      for(const el of $('metrics').children)el.classList.remove('different');
    }
    $('frozen').hidden=true;$('live').firstElementChild.hidden=true;$('save').textContent='図を比較';retained=null;
  }
  function compare(){
    if(retained){clearCompare();resize();return}
    const still=$('still');still.width=canvas.width;still.height=canvas.height;
    still.getContext('2d').drawImage(canvas,0,0);
    retained={s:{...s},masked:d.hidden};
    $('frozen').firstElementChild.textContent='変更前'+(motion?'　'+fmt(t,precision())+' '+second:'');
    setMetric($('was'),model.v);$('live').append($('metrics'));
    $('frozen').hidden=false;$('live').firstElementChild.hidden=false;$('save').textContent='比較を閉じる';
    resize();paint();toast('今の図を残しました。条件を変えて比べましょう。')
  }
  function resetView(){zoom=1;dx=dy=0;Object.assign(cam,angle());$('fit').textContent='自動';if(model)paint()}
  function bounds(){dx=clamp(dx,-450*max(0,zoom-1),450*max(0,zoom-1));dy=clamp(dy,-243*max(0,zoom-1),243*max(0,zoom-1))}
  function scale(z,at=[450,243]){
    const a=zoom;zoom=clamp(z,.7,3.6);dx=at[0]-450-(at[0]-450-dx)*zoom/a;dy=at[1]-243-(at[1]-243-dy)*zoom/a;
    bounds();$('fit').textContent=round(zoom*100)+'%';paint()
  }
  function pointer(e){
    const r=canvas.getBoundingClientRect(),k=min(r.width/900,r.height/486);
    return [(e.clientX-r.left-r.width/2)/k+450,(e.clientY-r.top-r.height/2)/k+243]
  }
  const world=([x,y])=>[(x-450-dx)/zoom+450,(y-243-dy)/zoom+243];
  const hit=([x,y])=>d.hits.slice().reverse().find(h=>h.r?Math.hypot(x-h.x,y-h.y)<=h.r:(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h));
  const pts=new Map();let held,pinch;
  const dist=()=>{const [p,q]=[...pts.values()];return Math.hypot(p[0]-q[0],p[1]-q[1])};
  function gesture(){
    canvas.style.touchAction=meta.three||def.hint||d.hits.length||zoom>1?'none':'pan-y';
    canvas.onpointerdown=e=>{
      const pos=pointer(e),w=world(pos);pts.set(e.pointerId,pos);
      canvas.setPointerCapture(e.pointerId);
      if(pts.size>1){held=null;pinch=dist();return}
      const h=hit(w);held={p:pos,h,pan:e.shiftKey||!meta.three};
      if(h&&!h.r)h.move(...w,u)
    };
    canvas.onpointermove=e=>{
      const p=pointer(e),w=world(p);
      if(!pts.has(e.pointerId)){canvas.style.cursor=hit(w)||meta.three||zoom>1?'grab':'default';return}
      pts.set(e.pointerId,p);
      if(pts.size===2){const next=dist();if(pinch>0)scale(zoom*next/pinch);pinch=next;return}
      if(!held)return;
      const [x,y]=held.p;held.p=p;
      if(held.h){held.h.move(...w,u);return}
      if(held.pan){dx+=p[0]-x;dy+=p[1]-y;bounds()}
      else{cam.yaw-=(p[0]-x)*.009;cam.pitch=clamp(cam.pitch+(p[1]-y)*.008,-PI/2,PI/2)}
      paint()
    };
    canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{pts.delete(e.pointerId);held=null};
  }
  $('fit').onclick=()=>resetView();$('out').onclick=()=>{scale(zoom/1.22);gesture()};$('in').onclick=()=>{scale(zoom*1.22);gesture()};
  canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||meta.three){e.preventDefault();scale(zoom*Math.exp(-e.deltaY*.0018),pointer(e))}},{passive:false});
  $('save').onclick=compare;
  for(const [key,a,b] of [['front',0,0],['top',0,PI/2],['side',PI/2,0],['angle',angle().yaw,angle().pitch]]){
    $(key).onclick=()=>{cam.yaw=a;cam.pitch=b;paint()}
  }
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.body.requestFullscreen)await document.body.requestFullscreen();
      else document.body.classList.toggle('large');
    }catch{document.body.classList.toggle('large')}
    if(!document.fullscreenElement&&document.body.classList.contains('large')){$('station').scrollIntoView({block:'start'});toast('拡大表示中です。もう一度押すと戻ります。')}
  };
  document.addEventListener('fullscreenchange',()=>{document.body.classList.toggle('large',!!document.fullscreenElement);resize()});
  function solved(){
    clearTimeout(correctTimer);$('correct').hidden=false;correctTimer=setTimeout(()=>$('correct').hidden=true,850);
  }
  function resetQuestion(){
    if(mode>=2&&retained&&!retained.masked)clearCompare();
    clearTimeout(correctTimer);$('correct').hidden=true;
    quizDone=false;examValues=null;$('read').checked=mode<2&&manualRead;
    $('read').disabled=mode>=2;
    for(const ref of Object.values(refs))ref.group.hidden=false;
    $('response').hidden=false;
    $('feedback').textContent='';$('response').replaceChildren();delete $('task').dataset.prompt;
    if(mode<2)return;
    $('taskTitle').textContent=mode===2?'結果を予想しよう':'入試演習 ・ 計算';
    if(mode===2){
      const [ask,answer,other,why]=op(def.quiz);
      $('task').textContent=ask;
      const answers=[answer,...(Array.isArray(other)?other:[other])].sort(()=>Math.random()-.5);
      for(const option of answers)$('response').append(button(option,e=>{
        const ok=option===answer;
        e.currentTarget.setAttribute('aria-pressed',String(ok));
        if(ok){solved();quizDone=true;$('read').checked=true;$('feedback').textContent='正解。'+why;
          $('response').querySelectorAll('button').forEach(b=>b.disabled=true);paint()}
        else{$('feedback').textContent='もう一度、図の変化を確認しましょう。';e.currentTarget.disabled=true}
      }))
    }else{
      const input=el('input');input.type='text';input.inputMode='decimal';input.id='answer';input.placeholder='数値を入力';input.setAttribute('aria-label','解答の数値');
      const grade=()=>{
        if(!examValues||playing||quizDone)return;
        const raw=input.value.normalize('NFKC').trim().replace(/[−ー]/g,'-');
        if(examValues.infinite){
          if(!['∞','無限遠','無限大','平行','平行光','平行光線','像を結ばない','像ができない'].includes(raw.replace(/\s/g,''))){
            $('feedback').textContent='レンズを通った後の光線が交わるか、作図で確かめましょう。';return
          }
          solved();quizDone=true;$('read').checked=true;input.disabled=send.disabled=true;
          $('feedback').textContent='正解。'+examValues.exp;paint();return
        }
        if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)||!Number.isFinite(+raw)){$('feedback').textContent='数値を入力してください。';return}
        const {value,unit,exp,precision}=examValues;
        const ok=Lab.exercise.acceptable(+raw,value,id);
        if(ok){
          solved();quizDone=true;$('read').checked=true;$('feedback').textContent='正解。'+fmt(value,precision)+(unit?' '+unit:'')+'。'+exp;input.disabled=send.disabled=true;paint()
        }else $('feedback').textContent='符号と単位をそろえて、もう一度計算しましょう。'
      };
      input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)grade()};
      const send=button('答え合わせ',grade);send.className='primary';
      const row=el('div',null,'choices');
      row.append(button('考え方',()=>{if(!quizDone)$('feedback').textContent=def.formula}),button('解説を見る',()=>{
        if(!examValues||playing||quizDone)return;
        const {value,unit,exp,precision}=examValues;quizDone=true;$('read').checked=true;input.disabled=send.disabled=true;
        $('feedback').textContent=fmt(value,precision)+(unit?' '+unit:'')+'。'+exp;paint()
      }));
      const retry=button('もう一度解く',()=>{resetQuestion();paint()});retry.id='retry';retry.hidden=true;
      $('response').append(input,send,row,retry)
    }
  }
  function syncExam(){
    const [ask,index,explain]=op(def.task);
    const [,measured,unit='',precision=2]=model.v[index];
    const infinite=id==='W14'&&measured==='無限遠';
    const invalid=!Number.isFinite(measured)&&!infinite;
    $('response').hidden=invalid||playing;
    if(invalid||playing){
      examValues=null;delete $('task').dataset.prompt;
      $('task').textContent=playing?'一時停止して、その時刻の条件で解いてみましょう。':id==='A15'?'まだ測定時間が0秒です。コマ送りで時間を進めてから計算しましょう。':'端点では正の有限な抵抗を推定できません。接点を0 cmと100 cmの間に置きましょう。';
      return
    }
    if(infinite){
      $('task').textContent='物体は凸レンズの焦点上です。像はどこにできますか。言葉または記号で答えましょう。';
      $('answer').inputMode='text';$('answer').placeholder='像ができる位置';
      examValues={infinite:true,value:'無限遠',unit:'',exp:'光は平行に出るので、有限の位置には像を結びません。像距離は無限遠と表します。'};return
    }
    const value=id!=='T18'&&abs(measured)<1e-10?0:measured;
    const givens=Lab.exercise.explain(id,model,s);
    const time=motion?'時刻 '+fmt(t,max(5,def.precision||0))+' '+second+'。':'';
    const prompt=ask+' '+time+(unit&&!ask.includes(unit)?'単位は '+unit+'。':'')+
      (Lab.exercise.exact.has(id)?'値を正確に入力します。':'有効数字は2〜3桁が目安です。');
    const key=prompt+givens.join('|');
    if($('task').dataset.prompt!==key){
      $('task').dataset.prompt=key;$('task').textContent=prompt;
      if(givens.length)$('task').append(el('small',givens.join('　'),'given'))
    }
    examValues={value,unit,precision:max(6,precision),exp:explain};
  }
  function setMode(n,jump=true){
    mode=n;if(n>=2){playing=false;clearCompare()}
    Array.from($('mode').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
    $('exercise').hidden=mode<2;$('log').hidden=mode!==1;
    $('details').open=false;$('guide').textContent=mode===1?(def.labGuide||meta.op).replace(/。?$/,'。')+'記録ボタンでこの条件と結果を残します。':meta.op.replace(/。?$/,'。');
    if(mode===1&&!$('quick')){
      const q=button('記録する',()=>record());q.id='quick';q.className='primary';$('reset').before(q);
    }
    if($('quick'))$('quick').hidden=mode!==1;
    resetQuestion();paint();
    if(mode===1)notebook();
    if(jump&&mode>=2&&window.innerWidth<=910)$('exercise').scrollIntoView({block:'nearest'});
  }
  Array.from($('mode').children).forEach((b,i)=>b.onclick=()=>setMode(i));
  function fields(){
    const cols=controls.map(x=>[x.name,x.type==='choice'?x.options[s[x.key]]:s[x.key],x.unit||'',8]);
    if(motion)cols.push(['時刻',t,second,max(3,precision())]);
    return cols.concat(model.v,model.extra||[])
  }
  function record(){
    if(rows.length>=500){toast('記録は500行までです。CSVに保存できます。');return}
    const cols=fields();
    if(rows.length&&cols.some((x,i)=>x[0]!==schema[i]?.[0]||x[2]!==schema[i]?.[2])){
      toast('測定量の種類が変わりました。記録を保存し、前の行を戻してください。');return
    }
    if(!rows.length)schema=cols;
    rows.push(cols.map(x=>x[1]));notebook();
    $('table').scrollTop=$('table').scrollHeight;toast(rows.length+'回目を記録しました')
  }
  const label=([s,,unit])=>s+(unit?' ('+unit+')':'');
  function notebook(){
    if(!rows.length)schema=fields();
    const table=el('table'),tr=el('tr');tr.append(el('th','回'));
    schema.forEach(col=>tr.append(el('th',label(col))));
    const head=el('thead');head.append(tr);table.append(head);
    const body=el('tbody');rows.forEach((row,i)=>{
      const line=el('tr');line.append(el('td',i+1));
      row.forEach((v,j)=>line.append(el('td',fmt(v,max(3,schema[j]?.[3]??2)))));body.append(line)
    });
    table.append(body);$('table').replaceChildren(table);$('undo').disabled=$('csv').disabled=!rows.length;
    const offset=controls.length+Number(motion);
    ['xvar','yvar'].forEach((name,i)=>{
      const sel=$(name),prior=sel.value;sel.replaceChildren();
      schema.forEach((col,k)=>{if(Number.isFinite(col[1])||rows.some(x=>Number.isFinite(x[k]))||def.axes?.includes(col[0]))sel.add(new Option(label(col),k))});
      let key=def.axes?.[i];
      if(typeof key==='string')key=schema.findIndex(x=>x[0]===key);
      const first=key??(i?offset:0);
      const opts=Array.from(sel.options).map(e=>+e.value);
      sel.value=prior!==''&&opts.includes(+prior)?prior:opts.includes(first)?first:(i?opts.at(-1):opts[0])
    });
    graph()
  }
  function graph(){
    const i=+$('xvar').value,j=+$('yvar').value;
    if(!schema[i]||!schema[j])return;
    const pts=rows.filter(r=>Number.isFinite(r[i])&&Number.isFinite(r[j])).map(r=>[r[i],r[j]]);
    const c=$('points').getContext('2d');c.setTransform(4/3,0,0,4/3,0,0);
    const pen=new Draw(c);pen.clear();$('slope').textContent='';
    if(!pts.length){pen.text('測定を記録すると、ここに点が並びます。',450,235,muted,26);return}
    const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);
    const lim=arr=>{
      const a=min(...arr),b=max(...arr),p=(b-a||abs(a)||1)*.12;
      return [a-p,b+p]
    };
    const [a,b]=lim(xs),[l,h]=lim(ys),z=pen.chart(104,55,748,355,a,b,l,h,label(schema[i]),label(schema[j]));
    const n=pts.length,avg=a=>a.reduce((s,k)=>s+k,0)/n,ex=avg(xs),ey=avg(ys);
    const varX=avg(xs.map(x=>(x-ex)**2));
    if(varX>0&&min(...xs)<max(...xs)){
      const slope=avg(pts.map(([x,y])=>(x-ex)*(y-ey)))/varX,intercept=ey-slope*ex;
      z.plot(x=>slope*x+intercept,blue,3);
      $('slope').textContent='直線で近似した傾き '+fmt(slope,5)+'　切片 '+fmt(intercept,5)+'（有限の数値をもつ '+n+' 点）'
    }
    for(const [x,y] of pts)z.point(x,y,gold,9)
  }
  $('record').onclick=record;$('undo').onclick=()=>{rows.pop();notebook()};$('xvar').onchange=$('yvar').onchange=graph;
  $('csv').onclick=()=>{
    if(!rows.length)return;
    function cell(v){
      const text=typeof v==='number'?String(+v.toPrecision(15)):String(v??'').replace(/^\s*[=+@-]/,m=>"'"+m);
      return '"'+text.replaceAll('"','""')+'"'
    }
    const csv=[['実験番号','回',...schema.map(label)],...rows.map((r,i)=>[id,i+1,...r])].map(r=>r.map(cell).join(',')).join('\r\n');
    const a=el('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download=id+'-実験記録.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  };
  function fav(){
    const yes=catalog.ids('physics.favorites').includes(dataId),label=yes?'お気に入りから外す':'お気に入りに追加';
    $('fav').setAttribute('aria-label',label);$('fav').setAttribute('aria-pressed',String(yes));$('fav').title=label;$('fav').textContent=yes?'♥':'♡'
  }
  function linked(item){
    const a=el('a');a.href=route(item);a.append(el('b',item.id),document.createTextNode(item.title+(item.three?'　3D':'')));
    if(item.id===id)a.setAttribute('aria-current','page');
    return a
  }
  let list=[],category='',resume=false;
  function filter(){
    if(catalog.experimentNumber($('find').value)&&category){
      category='';Array.from($('groups').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(!i)))
    }
    const selected=catalog.search(list.filter(x=>!category||x.subject===category),$('find').value);
    $('matches').replaceChildren();$('count').textContent=selected.length+' 件'+(selected.length?'':'。短い語で試してください。');
    for(const x of selected){
      const a=el('a'),key=catalog.primary(x,'re');a.href=x.routes[key];
      a.append(el('b',x.labId||x.subject),document.createTextNode(x.title),el('small',x.unit||x.subject));
      if(x.id===dataId)a.setAttribute('aria-current','page');
      $('matches').append(a)
    }
    $('matches').scrollTop=0;
  }
  async function choose(term=''){
    resume=playing;playing=false;paint();$('find').value=term;category='';$('picker').showModal();$('find').focus();
    if(!list.length){
      try{list=await catalog.load()}catch{}
      const have=new Set(list.map(x=>x.id));
      list.push(...items.filter(x=>!have.has(code(x))).map(x=>({...x,labId:x.id,id:code(x),subject:x.group,routes:{original:route(x)},terms:catalog.normalize?.([x.id,x.group,x.unit,x.title,x.op,x.see,x.tags].join(' '))||[x.id.toLowerCase(),x.title,x.unit,x.op,x.group].join(' ')})));
    }
    const groups=['','力学','熱力学','波動','電磁気','原子','天体','数学補助','その他'].filter(g=>!g||list.some(x=>x.subject===g));$('groups').replaceChildren();
    groups.forEach(group=>{
      const b=button(group||'全分野',()=>{
        category=group;Array.from($('groups').children).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filter()
      });b.setAttribute('aria-pressed',String(!group));$('groups').append(b)
    });filter();
  }
  function links(){
    document.title=id+' '+meta.title+'｜物理シミュレーター';$('title').textContent=meta.title;$('number').textContent=id;
    $('category').textContent=meta.group+'　／　'+meta.unit;$('question').textContent=def.question;
    $('see').textContent=meta.see;$('formula').textContent=def.formula;$('note').textContent=def.note;
    canvas.setAttribute('aria-label',meta.title+'。'+meta.op);
    $('back').href=catalog.localURL('./');
    const prev=catalog.get('physics.return',true);
    if(prev!=null)$('back').href+='#back=1&'+prev.replace(/^#/,'');
    if(meta.parentPath){$('origin').hidden=false;$('origin').href=new URL(meta.parentPath,catalog.base).href;$('origin').title=meta.parentTitle}
    catalog.record(dataId,meta.three?'3d':'original');fav();
    $('fav').onclick=()=>{catalog.toggle(dataId);fav()};
    $('choose').onclick=()=>choose();$('searchUnit').onclick=()=>choose(meta.unit);
    $('copyCode').textContent=id+' をコピー';
    $('copyURL').hidden=location.protocol==='file:';
    const copy=async(value,caption)=>{
      try{await navigator.clipboard.writeText(value);$('count').textContent=caption+'をコピーしました'}
      catch{window.prompt(caption,value)}
    };
    $('copyCode').onclick=()=>copy(id,'番号');$('copyURL').onclick=()=>copy(new URL(route(meta),location.href).href,'教材のリンク');
    $('close').onclick=()=>$('picker').close();$('find').oninput=filter;
    $('find').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('matches').querySelector('a')?.click()};
    $('picker').onclose=()=>{if(resume)start(true)};
    const order=items.filter(x=>x.id!==id&&x.group===meta.group);
    const near=x=>(x.unit===meta.unit?100:0)+(def.related?.includes(x.id)?200:0)-abs(+x.id.slice(1)-Number(id.slice(1)));
    for(const other of order.sort((a,b)=>near(b)-near(a)).slice(0,4))$('next').append(linked(other));
    window.addEventListener('storage',fav);window.addEventListener('pageshow',fav);
    document.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||$('picker').open||/INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY/.test(e.target.tagName))return;
      if(e.key==='/'){e.preventDefault();choose()}
      if(motion&&e.code==='Space'){e.preventDefault();start(!playing)}
      if(meta.three&&e.key.startsWith('Arrow')){
        e.preventDefault();cam.yaw+=(e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0);
        cam.pitch=clamp(cam.pitch+(e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0),-PI/2,PI/2);paint()
      }
    })
  }
  readyState();links();buildControls();setMode(0,false);gesture();resize();
  window.addEventListener('resize',resize);
  new ResizeObserver(()=>resize()).observe(canvas);
  document.addEventListener('visibilitychange',()=>{lastFrame=0;schedule()});
  if(playing)schedule();
  // Exposes the measured state for repeatable classroom checks and browser tests.
  window.Bench={id,meta,def,s,u,d,rows,get model(){return model},get time(){return t},get zoom(){return zoom},get mode(){return mode},apply,paint};
})();
