// Check actual browser requests in a fresh context per lesson (no shared favicon cache).
// Use SITE_URL=https://…/ or the loopback server in README.md. Times are diagnostic only.
'use strict';
const {browser,base,labPage,assert,json}=require('./experiments/runner.cjs');
const fields={M:'mechanics',T:'thermal',W:'waves',E:'electric',A:'atoms'};
const file=base.startsWith('file:');

browser(async({page,errors})=>{
  const results=[];
  async function check(path,ready,verify){
    const p=await page();
    const requests=[];
    p.setDefaultTimeout(20000);
    p.on('request',r=>requests.push(r.url()));
    try{
      const response=await p.goto(new URL(path,base).href,{waitUntil:'load'});
      if(!file)assert(response.ok(),path);
      await p.waitForFunction(ready);
      const info=await p.evaluate(()=>{
        const nav=performance.getEntriesByType('navigation')[0];
        const assets=performance.getEntriesByType('resource');
        return {
          title:document.title,
          icons:[...document.querySelectorAll('link[rel~="icon"]')].map(a=>a.href),
          ttfb:Math.round(nav.responseStart),load:Math.round(nav.loadEventEnd),
          bytes:[nav,...assets].reduce((total,a)=>total+a.transferSize,0),
        };
      });
      assert(info.icons.length>0 && info.icons.every(href=>href.startsWith(base)),path+' icon');
      const scripts=requests.filter(x=>new URL(x).pathname.endsWith('.js')).map(x=>x.slice(base.length));
      if(verify)await verify(p,requests,scripts);
      assert(!requests.some(x=>/^https?:/.test(x)&&!x.startsWith(base)),path+' outside this site');
      results.push({...info,path,scripts});
    }finally{await p.close()}
  }
  const home=file?'index.html':'./';
  await check(home,()=>document.querySelector('canvas.preview')?.width===600,async(p,requests)=>{
    assert.equal(await p.locator('.sim-card').count(),246);
    assert.equal(requests.filter(x=>x.endsWith('/data/simulators.json')).length,file?0:1);
    assert.equal(requests.filter(x=>x.endsWith('/previews.js')).length,1);
    assert(!requests.some(x=>x.endsWith('.webp')));
  });
  await check(home+'#figure=cg',()=>document.querySelector('img.preview')?.naturalWidth>0,async(p,requests,scripts)=>{
    assert(!scripts.includes('assets/previews.js'));
    assert(requests.filter(x=>x.endsWith('.webp')).length<40);
    await p.locator('button[data-figure="line"]').click();
    await p.waitForFunction(()=>document.querySelector('canvas.preview')?.width===600);
    assert.equal(requests.filter(x=>x.endsWith('/previews.js')).length,1);
  });
  for(const id of ['M01','T04','W04','E02','A01']){
    await check(labPage(id),()=>!!window.Bench?.model,async(p,requests,scripts)=>{
      assert.equal(await p.evaluate(()=>Bench.id),id);
      const used=Object.values(fields).filter(name=>scripts.includes('simulators/experiments/'+name+'.js'));
      assert.deepEqual(used,[fields[id[0]]],id);
      assert.equal(await p.evaluate(()=>performance.getEntriesByType('navigation')[0].redirectCount),0);
    });
  }
  // Bookmarks saved with the long form must still work on both hosts.
  await check('simulators/experiments/index.html?id=ｗ-４',()=>window.Bench?.id==='W04');
  for(const path of ['spring-horizontal/','spring-horizontal/Remake-spring-horizontal.html',
    'double-spring/','double-spring/Remake-double-spring.html','double-spring/ver0.01.html']){
    await check('simulators/'+path+(file&&path.endsWith('/')?'index.html':''),
      ()=>!!document.querySelector('.period-equations msqrt mfrac'),async(p,requests,scripts)=>{
        assert(!scripts.some(x=>/mathjax/i.test(x)));
        assert.equal(requests.filter(x=>x.endsWith('/data/simulators.json')).length,
          file||path.endsWith('ver0.01.html')?0:1,path);
        for(const width of [1360,390,320]){
          await p.setViewportSize({width,height:830});
          assert(await p.locator('.period-equations').evaluate(e=>e.scrollWidth<=e.clientWidth+1),path+' '+width);
        }
      });
  }
  for(const path of ['loop-coaster/coaster1.00.html','momentum/momentamsimver1.00.html','projectile/Re-projectile.html'])
    await check('simulators/'+path,()=>!!document.querySelector('canvas,svg'));
  await check('assets/vendor/third-party.html',()=>!!document.querySelector('h1'));
  if(!file){
    const p=await page();
    try{
      for(const name of ['favicon.ico','assets/favicon-32.png','assets/favicon.svg','assets/apple-touch-icon.png']){
        const res=await p.request.get(new URL(name,base).href);
        assert.equal(res.status(),200,name);
        assert.match(res.headers()['content-type'],/^image\//,name);
        assert((await res.body()).length>100,name);
      }
    }finally{await p.close()}
  }
  json('startup',{base,results,errors});
  console.log('Startup',results.length,'screens, errors',errors.length);
}).catch(e=>{console.error(e);process.exitCode=1});
