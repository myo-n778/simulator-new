// Follow all unique visible routes from the built catalog, plus four unlisted originals.
// SITE_URL may be a directory with a Japanese name, a relocated subpath or a local file URL.
'use strict';
const {assert,browser,json,base}=require('./runner.cjs');
const home=new URL('index.html',base).href,local=base.startsWith('file:');
const sample=new RegExp(process.env.SAMPLE||'');
browser(async({page,errors})=>{
 const main=await page();
 await main.goto(home);await main.locator('.sim-card').first().waitFor();
 const routes=await main.evaluate(async()=>{
   const all=await PhysicsCatalog.load();
   const urls=all.flatMap(x=>Object.entries(x.routes).map(([version,url])=>({id:x.id,number:x.labId||'',version,url})));
   for(const path of ['double-spring/ver0.01.html','loop-coaster/coaster1.00.html','momentum/momentamsimver1.00.html','projectile/Re-projectile.html'])
     urls.push({id:path.split('/')[0],number:'',version:'archive',url:PhysicsCatalog.localURL('simulators/'+path)});
   return urls;
 });
 await main.close();
 assert.equal(routes.length,288);assert.equal(new Set(routes.map(x=>x.url)).size,288);
 const rows=[],selected=routes.filter(x=>sample.test(x.number||x.id));
 let n=0;
 async function worker(){
   const p=await page(1240,820);
   while(n<selected.length){
     const {id,version,number,url}=selected[n++],row={id,version};rows.push(row);
     try{
       assert(url.startsWith(base),url);
       const sameDocument=p.url().split('#')[0]===url.split('#')[0];
       const topic=version==='3d' && new URL(url).hash.slice(1);
       const response=await p.goto(url,{waitUntil:'load',timeout:30000});
       // An in-page 3D topic change has no document response. Check the selected scene too.
       if(response)assert(local || response.ok(),url);
       else assert(sameDocument && topic && p.url()===url,url);
       if(topic){
         assert.equal(topic,id);
         await p.waitForFunction(id=>document.getElementById('topic')?.value===id,id);
       }
       row.navigation=response?'document':'fragment';
       await p.evaluate(()=>new Promise(fn=>requestAnimationFrame(()=>requestAnimationFrame(fn))));
       const status=await p.evaluate(()=>{
         const home=document.querySelector('.sim-shell-back,[data-catalog-back],#back');
         return {title:document.title,characters:document.body.innerText.trim().length,
          directory:document.querySelector('#listing,body > table#table')!=null&&document.title.startsWith('Index of'),
          number:window.Bench?.id||'',back:home?.href?.split('#')[0],
          icon:!!document.querySelector('link[rel~="icon"][href]'),
          scene:!!document.querySelector('canvas,svg'),menu:!!document.querySelector('.lesson-menu')};
       });
       Object.assign(row,status);assert(status.title&&status.characters>3&&!status.directory,JSON.stringify(status));
       if(number)assert.equal(status.number,number);
       assert(status.icon,id+' needs a tab icon');
       if(local&&status.back)assert.equal(status.back,home);
     }catch(e){row.error=e.message.slice(0,360)}
   }
   await p.close()
 }
 await Promise.all([worker(),worker(),worker()]);
 const bad=rows.filter(x=>x.error);
 json('routes',{local,total:rows.length,rows,errors});
 console.log('Routes',local?'file':'http',rows.length,'failures',bad.length,bad.slice(0,3),'errors',errors.length);
 assert.equal(bad.length,0)
}).catch(e=>{console.error(e);process.exitCode=1});
