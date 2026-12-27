// Exercise the real page for each laboratory route. No CDN or accounts needed.
'use strict';
const {browser,json,labPage,assert,write}=require('./runner.cjs');
const {Experiments}=require('./models.cjs');
const sample=process.env.SAMPLE?new RegExp(process.env.SAMPLE):null;
const widths=process.env.WEBKIT?[[1024,768],[820,1180],[390,844],[1366,768]]:[[1360,850],[1280,720],[1024,768],[820,1180],[390,844],[320,640]];
function dimensions(){
  const width=e=>e.getBoundingClientRect().width;
  const $=s=>document.getElementById(s), r=$('scene').getBoundingClientRect();
  const larger=[...document.querySelectorAll('button,a,input[type=number],.control,.stats>div,.value,#stage,#view,#clock,#metrics,#question,#status,#title,#controls,.modes')].filter(el=>el.clientWidth>1&&el.scrollWidth>el.clientWidth+2);
  return {width:innerWidth,view:Math.round(r.width),height:Math.round(r.height),overflow:document.documentElement.scrollWidth-innerWidth,
    cut:larger.map(el=>(el.id||el.className||el.innerText)+'+'+(el.scrollWidth-el.clientWidth)).slice(0,6),
    control:Math.floor(width($('controls'))),viewport:innerHeight,visible:Math.round(Math.min(r.bottom,innerHeight)-Math.max(0,r.top))};
}
async function interact(id){
  const $=s=>document.getElementById(s),b=window.Bench,D=b.def;
  const assert=(ok,info)=>{if(!ok)throw Error(id+' '+info)};
  const rr={id,timed:!!D.len,controls:[],examples:0,actions:0,quiz:false,exam:false,notebook:false,drag:b.d.hits.length>0,flags:[],modes:[]};
  const click=k=>$(k).click(),inputs=D.controls.filter(x=>x.key);
  const init=()=>click('reset');
  const pause=()=>{if(b.u.playing)click('play')};
  let off=document.createElement('canvas');off.width=222;off.height=120;
  const raw=off.getContext('2d',{willReadFrequently:true});
  const pixels=canvas=>{
    raw.drawImage(canvas||$('scene'),0,0,off.width,off.height);
    const data=raw.getImageData(0,0,off.width,off.height).data;
    let h=1,count=0;
    for(let j=0;j<data.length;j+=4){
      h=Math.imul(h,31)+data[j]+3*data[j+1]+11*data[j+2]|0;
      count+=data[j]+data[j+1]+data[j+2]>338
    }
    assert(count>14,'blank canvas');return h
  };
  const valid=tag=>{
    const msg=$('metrics').textContent+$('status').textContent;
    assert(!/NaN|Infinity|undefined|null/.test(msg),tag+' invalid value '+msg);
    const m=b.model;assert(m.v.length===$('metrics').children.length,tag+' readouts');
    return pixels();
  };
  const set=(key,v)=>{
    const node=document.querySelector('[data-key="'+key+'"]'),r=node.querySelector('input[type=range]');
    if(r){if(r.disabled)return false;r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))}
    else {const btn=node.querySelectorAll('button')[v];if(btn.disabled)return false;btn.click()}
    pause();return true
  };
  const mode=i=>{$('mode').children[i].click();rr.modes.push(b.mode)};
  const range=(k,v)=>{$(k).value=v;$(k).dispatchEvent(new Event('input',{bubbles:true}))};
  const wait=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  assert(b.id===id&&$('number').innerText===id,'mismatched id');
  assert($('title').textContent===b.meta.title&&$('question').textContent===D.question,'title');
  assert(b.time===0&&!b.u.playing,'open paused at zero');
  const first=valid('start');
  assert($('camera').hidden!==b.meta.three,'camera');
  assert($('clock').hidden===(!D.len||!!D.idle?.(b.s,b.u)),'clock');
  assert(inputs.length===document.querySelectorAll('#inputs .control').length,'controls');
  if(D.len){
    if(D.start>0&&!D.idle?.(b.s,b.u)){
      assert(!$('sampleTime').hidden,'missing example time');
      click('sampleTime');assert(Math.abs(b.time-Math.min(D.start,b.u.duration))<1e-8&&!b.u.playing,'example time');
      valid('example time');
    }
    click('rewind');assert(b.time===0,'rewind');const t0=valid('start time');
    click('step');assert(b.time>0&&!b.u.playing,'frame');
    range('seek',376);assert(Math.abs(b.time-b.u.duration*.376)<1e-5,'seek');
    rr.timeChange=valid('seek')!==t0;
    $('speed').value='.5';$('speed').dispatchEvent(new Event('change'));
    let before=b.time;click('play');
    await wait();await wait();pause();assert(!b.u.playing&&b.time>before,'animation did not advance');
    rr.ran=true;
  }
  init();
  for(const c of inputs){
    init();assert(b.time===0&&!b.u.playing,'reset to zero');
    // When the phenomenon has not started at time zero, inspect the same demonstration instant too.
    if(D.len&&D.start>0&&!$('sampleTime').hidden)click('sampleTime');
    let enabled=false,changed=false,metric=false,tests=0;
    const before=valid('input baseline'),v=$('metrics').textContent;
    for(const x of c.type==='range'?[c.lo,c.hi]:c.options.map((_,j)=>j)){
      if(!set(c.key,x))continue;
      tests++;enabled=true;
      const out=valid(c.name);changed=changed||before!==out;metric=metric||$('metrics').textContent!==v;
    }
    rr.controls.push({key:c.key,name:c.name,enabled,tests,changed,metric})
  }
  init();
  for(const key of ['trace','vec']){
    const box=$(key);
    if(!box.parentElement.hidden){
      const baseline=pixels();click(key);if(pixels()===baseline)rr.flags.push(key);click(key)
    }
  }
  click('read');assert([...$('metrics').querySelectorAll('b')].every(x=>x.textContent.startsWith('？')),'mask');click('read');
  click('save');assert(!$('frozen').hidden,'compare did not open');const kept=pixels($('still'));
  if(D.len)range('seek',777);
  const a=inputs.find(c=>c.type==='range')||inputs[0];if(a)set(a.key,a.type==='range'?(a.init===a.lo?a.hi:a.lo):1);
  assert($('metrics').parentElement===$('live')&&$('was').children.length===$('metrics').children.length,'comparison values out of sync');
  assert(pixels($('still'))===kept,'saved frame changed');click('save');
  assert($('frozen').hidden&&$('metrics').parentElement===$('observation')&&$('changes').hidden,'comparison did not close');
  init();
  for(const node of $('examples').children){
    node.click();pause();valid('preset '+node.textContent);rr.examples++
  }
  if(id==='W08'){
    // Route the teaching tone through a silent offline buffer instead of an output device.
    const offline=new OfflineAudioContext(1,64000,48000);
    b.u.audio={resume(){},destination:offline.destination,currentTime:0,createGain:()=>offline.createGain(),createOscillator:()=>offline.createOscillator()};
    b.u.testAudio=offline;
  }
  init();
  for(const node of $('buttons').children){
    node.click();pause();valid('action '+node.textContent);rr.actions++
  }
  if(id==='W08'){
    const buffer=await b.u.testAudio.startRendering(),a=buffer.getChannelData(0);
    let peak=0;for(const v of a)peak=Math.max(peak,Math.abs(v));assert(peak>.001&&peak<.12,'test tone level');rr.tone=true;
  }
  init();mode(1);assert(!$('log').hidden,'missing table');
  click('quick');assert(b.rows.length===1,'record');
  const vary=inputs.find(c=>c.type==='range'&&!document.querySelector('[data-key="'+c.key+'"] input').disabled);
  if(vary)set(vary.key,vary.init===vary.hi?vary.lo:vary.hi);else if(D.len)range('seek',741);
  click('record');assert(b.rows.length===2,'second record');
  assert($('table').querySelectorAll('tbody tr').length===2,'table rows');
  assert($('xvar').options.length>0&&$('yvar').options.length>0,'notebook selectors');
  if($('xvar').value===$('yvar').value)rr.flags.push('axis duplicate');
  rr.axes=[$('xvar').selectedOptions[0].textContent,$('yvar').selectedOptions[0].textContent];
  $('yvar').selectedIndex=$('yvar').options.length-1;$('yvar').dispatchEvent(new Event('change'));
  pixels($('points'));click('undo');assert(b.rows.length===1,'undo');
  rr.notebook=true;init();assert(b.rows.length===1,'reset did not preserve measurements');
  mode(2);
  assert($('read').disabled&&!$('read').checked&&b.d.hidden,'reveal before quiz');
  const opt=[...$('response').querySelectorAll('button')];assert(opt.length>1&&opt.length===new Set(opt.map(n=>n.textContent)).size,'choices');
  const good=opt.find(v=>v.textContent===D.quiz[1]);const bad=opt.find(v=>v!==good);bad.click();
  assert($('correct').hidden&&b.d.hidden,'wrong quiz answer accepted');good.click();
  assert(!$('correct').hidden&&!b.d.hidden&&$('feedback').textContent.includes('正解'),'quiz correct not shown');rr.quiz=true;
  mode(3);
  if(id==='A15'){
    assert(b.time===0&&$('response').hidden&&b.model.v[2][1]==='未測定','no rate at time zero');
    click('sampleTime');
    assert(b.time>0&&!b.u.playing&&Number.isFinite(b.model.v[2][1]),'valid measurement time');
  }
  const hidden=Lab.exercise.hidden[id];
  if(hidden)assert(document.querySelector('[data-key="'+hidden+'"]').hidden,'answer visible');
  assert($('correct').hidden&&b.d.hidden&&$('answer')&&!$('response').hidden,'new task');
  const send=$('response').querySelector('.primary');
  $('answer').value='9999999999999';send.click();assert($('correct').hidden&&b.d.hidden,'wrong number accepted');
  const value=b.model.v[D.task[1]][1];
  $('answer').value=String(Math.abs(value)<1e-10&&id!=='T18'?0:value);send.click();
  assert(!$('correct').hidden&&!b.d.hidden&&$('feedback').textContent.includes('正解'),'correct number rejected '+value);
  rr.exam=true;click('retry');assert($('correct').hidden&&b.d.hidden,'retry');
  if(D.len){click('play');assert($('response').hidden,'answer while playing');pause();if(id==='A15'&&b.time===0){assert($('response').hidden,'zero-duration count rate');click('step')}assert(!$('response').hidden,'no answer on pause')}
  if(id==='W14'){
    set('p',1);set('a',12);set('f',12);
    assert(!$('response').hidden&&$('answer').inputMode==='text','focal point response');
    $('answer').value='0';$('response').querySelector('.primary').click();
    assert($('correct').hidden,'finite answer for parallel rays');
    $('answer').value='無限遠';$('response').querySelector('.primary').click();
    assert(!$('correct').hidden,'infinite image not accepted');set('a',18);
    assert($('answer').inputMode==='decimal'&&$('correct').hidden,'finite image after focus')
  }
  if(id==='E19'){range('opt-x',100);assert($('response').hidden,'endpoint not excluded');range('opt-x',60);assert(!$('response').hidden,'interior not restored')}
  mode(0);init();assert(!$('read').disabled&&$('read').checked,'readings not restored');
  assert(D.init||JSON.stringify(b.s)===JSON.stringify(Lab.setup(D))||D.adjust,'reset');
  assert(b.time===0&&!b.u.playing,'reset clock');
  assert(valid('reset')===first||b.u.run>1,'reset canvas');
  return rr
}
browser(async({page,errors})=>{
  const [w,h]=widths[0],p=await page(w,h,{hasTouch:!!process.env.WEBKIT});
  const rows=[];const labs=Experiments.filter(x=>!sample||sample.test(x.id));
  for(let {id} of labs){
    let row={id,dimensions:[]};rows.push(row);
    try{
      if(sample&&!process.env.QUIET)console.log('testing',id);
      await p.setViewportSize({width:w,height:h});
      await p.goto(labPage(id));await p.waitForFunction(()=>window.Bench?.model!=null);
      Object.assign(row,await p.evaluate(interact,id));
      for(const [ww,hh] of widths){
        if(ww!==w)await p.setViewportSize({width:ww,height:hh});
        const sizes=await p.evaluate(dimensions);row.dimensions.push(sizes)
      }
      await p.evaluate(()=>{
        const $=id=>document.getElementById(id);
        $('save').click();
        Array.from($('examples').children).at(-1)?.click();
        if(window.Bench.u.playing)$('play').click();
      });
      row.comparison=[];
      for(const [ww,hh] of widths.slice().reverse()){
        await p.setViewportSize({width:ww,height:hh});
        const paired=await p.evaluate(()=>{
          const q=s=>document.querySelector(s),container=q('#stage'),boxes=[...container.querySelectorAll('.stats>div,#changes,canvas,h3'),q('#changes')];
          const cut=boxes.filter(x=>x.clientWidth>1&&x.scrollWidth>x.clientWidth+2).map(x=>x.textContent.slice(0,10));
          return {width:innerWidth,visible:!q('#frozen').hidden,cut,
            overflow:document.documentElement.scrollWidth-innerWidth,delta:Math.abs(q('#still').clientWidth-q('#scene').clientWidth)}
        });
        row.comparison.push(paired);
      }
      assert(row.comparison.every(x=>x.visible&&x.overflow<2&&x.delta<3&&x.cut.length===0),'comparison '+JSON.stringify(row.comparison.filter(x=>!x.visible||x.overflow>=2||x.delta>=3||x.cut.length)));
      await p.evaluate(()=>{
        const $=id=>document.getElementById(id);
        $('read').click();
        if(!$('frozen').hidden)throw Error('Unmasked comparison still visible');
        $('reset').click()
      });
      if(process.env.SHOTS&&(!sample||sample.test(id))){
        await p.setViewportSize({width:w,height:h});await p.waitForTimeout(70);
        write('bench-'+id+'.png',await p.screenshot({animations:'disabled'}))
      }
    }catch(e){row.error=String(e.message).slice(0,360);console.error(row.error)}
    if(rows.length%15===0){json('bench-in-progress',rows);console.log('tested',rows.length,id)}
  }
  const fail=rows.filter(x=>x.error||!x.notebook||!x.exam||!x.quiz||(!x.controls.some(q=>q.changed)&&!x.timeChange)||x.dimensions.some(v=>v.overflow>1||v.view<220||v.cut.length));
  json('bench',{rows,errors,failures:fail.map(x=>x.id)});
  console.log('labs',rows.length,'failed',fail.length,fail.map(x=>x.id),'browser errors',errors.length,'presets',rows.reduce((a,r)=>a+(r.examples||0),0),'actions',rows.reduce((a,r)=>a+(r.actions||0),0));
  assert(rows.length>0&&!fail.length&&!errors.length)
}).catch(e=>{console.error(e);process.exitCode=1});
