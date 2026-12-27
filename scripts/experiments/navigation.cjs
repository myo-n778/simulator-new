// Integration checks on catalog + search, bookmark links and every return path.
const {browser,base,write,json,assert,labPage}=require('./runner.cjs');
const rows=require('../../data/simulators.json'),{Experiments}=require('./models.cjs');
const all=rows.filter(v=>v.labId),local=base.startsWith('file:');
browser(async({page,errors})=>{
 const p=await page(1360,850),report={all:rows.length,lab:all.length,keywords:{},widths:[]};
 const loaded=id=>p.waitForFunction(id=>window.Bench?.id===id,id,{timeout:20000});
 const home=new URL('index.html',base).href;
 const $=s=>p.locator(s),click=s=>$(s).click(),contents=()=>$('.sim-card').count();
 const c=id=>'[data-lab-id="'+id+'"]';
 const snap=async name=>write(name+'.png',await p.screenshot({animations:'disabled'}));
 await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>window.verifiedCopy=v}}));
 await p.goto(home);await $('.sim-card').first().waitFor();
 assert.equal(await contents(),246);assert.equal(all.length,134);
 const rel=await p.evaluate(async()=>{
   const a=await PhysicsCatalog.load(),e=a.filter(x=>x.labId);
   const result={missing:[],duplicates:[],links:0,parents:0,units:[]};
   let forms=0;
   for(const v of e){
     const id=v.labId,short=id[0]+Number(id.slice(1));
     for(const form of [id,id.toLowerCase(),short,short[0]+' '+short.slice(1),id[0]+'-'+id.slice(1),[...id].map(c=>String.fromCharCode(c.charCodeAt(0)+65248)).join('')]){
       const items=PhysicsCatalog.search(a,form);
       if(items.length!==1||items[0]!==v)result.missing.push(form);
       forms++;
     }
     const l=PhysicsCatalog.search(a,v.title);
     if(l[0]!==v)result.duplicates.push(v.title);
     const el=document.querySelector('[data-lab-id="'+id+'"]');
     const href=el.querySelector('.lesson').href;
     const start=location.hostname.endsWith('.pages.dev')?'':'index.html';
     if(!href.endsWith('/simulators/experiments/'+start+'?id='+id))result.missing.push(id+' href');
     result.links++;
     if(v.parent){
       const f=document.querySelector('[data-simulator-id="'+v.parent+'"] .follow a[href="'+href+'"]');
       if(!f||!el.querySelector('.parent-link'))result.missing.push(id+' parent');
       result.parents++;
     }
   }
   result.forms=forms;
   result.units=[...new Set(a.map(x=>x.unit))].sort((a,b)=>PhysicsCatalog.unitRank(a)-PhysicsCatalog.unitRank(b));
   return result;
 });
 assert.deepEqual(rel.missing,[]);assert.deepEqual(rel.duplicates,[]);assert.equal(rel.parents,56);assert.equal(rel.links,134);
 report.crossLinks=rel;
 for(let [text,ids] of [['きろくたいまー',['M01']],['開口端補正',['W04']],['しゃへい',['E10']],['ﾄﾞｯﾌﾟﾗｰ',['W20']],['アルファ線',['A16']],['霧箱',['A04']],['ニュートンリング',['W26']],['静電誘導',['E08']],['電界 電位',['E11']],['コイル 検流計',['E04']],['ガウス',['E09','E10']],['電位差計',['E20']],['油滴',['A02']],['光電ゲート',['M11']],['光学台',['W05']],['円運動',['M19']],['音叉',['W04']]]){
   await $('#search').fill(text);const hits=await $('.sim-card[data-lab-id]').evaluateAll(els=>els.map(e=>e.dataset.labId));
   for(let id of ids)assert(hits.includes(id),text+' target '+id+' among '+hits.join(' '));
   report.keywords[text]=hits
 }
 await click('[data-tab=labs]');assert.equal(await contents(),134);
 for(const [value,n] of [['new',78],['extended',56],['',134]]){
   await $('#kind').selectOption(value);assert.equal(await contents(),n)
 }
 for(const [value,test] of [['1',25],['2',73],['3',36],['direct',all.filter(v=>v.hasMeasure).length],['moving',all.filter(v=>v.hasTime).length],['fixed',all.filter(v=>!v.hasTime).length],['',134]]){
   await $('#focus-lab').selectOption(value);assert.equal(await contents(),test,value)
 }
 await click('#lab-space');assert.equal(await contents(),16);await click('#lab-space');
 const counts=await p.evaluate(()=>{
   const units=document.getElementById('unit'),seen=new Set(),out={};
   for(let option of [...units.options].slice(1)){
     units.value=option.value;units.dispatchEvent(new Event('change'));
     let a=[...document.querySelectorAll('.sim-card')];out[option.value]=a.length;
     a.forEach(x=>seen.add(x.dataset.labId));
   }
   return {units:out,count:seen.size}
 });
 report.unitNumbers=counts;assert.equal(counts.count,134);
 await click('[data-tab=labs]');
 for(let w of [1360,1024,820,744,390,320]){
   await p.setViewportSize({width:w,height:w>1000?827:878});await click('#open-toc');
   const rect=await p.evaluate(()=>{
     let m=document.getElementById('toc-items'),o=document.getElementById('toc');
     return [document.documentElement.scrollWidth,m.scrollWidth-m.clientWidth,o.scrollWidth-o.clientWidth,m.clientHeight]});
   assert(rect[0]<=w+1&&rect[1]<=1&&rect[2]<=1&&rect[3]>220,'TOC '+w+' '+rect.join(','));
   await click('[data-section=電磁気]');await $('#toc-unit').selectOption('直流回路');
   assert.equal(await $('#toc-items a').count(),Experiments.filter(x=>x.group==='電磁気'&&x.unit==='直流回路').length);
   assert.equal(await $('#toc-items .toc-question').count(),await $('#toc-items a').count());
   assert(await $('#toc-items').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&[...e.querySelectorAll('a')].every(a=>a.scrollWidth<=a.clientWidth+1&&a.querySelector('.toc-question').innerText.length>0)),'unit question width '+w);
   if(w===1360||w===390)await snap('contents-'+w);
   await $('#toc-search').fill('Ｗ ４');assert.equal(await $('#toc-items a').count(),1);
   assert.equal(await $('#toc-items a').evaluate(a=>a.href),labPage('W04'));
   await click('#toc-close');report.widths.push(w)
 }
 await p.setViewportSize({width:1360,height:850});
 await click('[data-subject=電磁気]');await $('#unit').selectOption('直流回路');await click('[data-figure=cg]');
 await $(c('E18')+' .preview[src]').waitFor();await p.evaluate(()=>Promise.all([...document.querySelectorAll('img[src]')].map(x=>x.decode())));await snap('electric-index');
 await click(c('E18')+' .save');await click(c('E18')+' .lesson');await loaded('E18');await $('#scene').waitFor();
 assert.equal(p.url(),labPage('E18'));
 if(!local)assert.equal(await $('#fav').getAttribute('aria-pressed'),'true');
 assert.equal(await $('#origin').count(),1);
 await click('#choose');await $('#matches a').first().waitFor();
 assert.equal(await $('#matches a').count(),246);
 await click('#copyCode');assert.equal(await p.evaluate(()=>window.verifiedCopy),'E18');
 if(!local){await click('#copyURL');assert.equal(await p.evaluate(()=>window.verifiedCopy),labPage('E18'))}
 await $('#find').fill('e-02');assert.equal(await $('#matches a').count(),1);await $('#find').press('Enter');
 await p.waitForURL(labPage('E02'));await loaded('E02');await $('#question').waitFor();
 await click('#back');await $('.sim-card').first().waitFor();
 if(!local){
   assert.equal(await $('#unit').inputValue(),'直流回路');assert.equal(await $('[data-tab=labs]').getAttribute('aria-pressed'),'true');
   await click('[data-tab=favorites]');assert.equal(await contents(),1);
   await click('[data-tab=recent]');assert.deepEqual(await $('.sim-card').evaluateAll(els=>els.map(e=>e.dataset.labId)),['E02','E18'])
 }
 await click('[data-tab=all]');await click('[data-figure=line]');await click('#open-toc');await click('[data-section=波動]');
 await $('#toc-unit').selectOption('音の共鳴');await $('#toc-search').fill('音叉');
 await $('#toc-items a[href*="id=W04"]').click();await p.waitForURL(labPage('W04'));await loaded('W04');await click('#back');await $('.sim-card').first().waitFor();
 if(!local){
   await $('#toc[open]').waitFor();assert.equal(await $('#toc-unit').inputValue(),'音の共鳴');assert.equal(await $('#toc-search').inputValue(),'音叉');
   await click('#toc-close')
 }
 await p.goto(new URL('3d/index.html#doppler-effect',base).href);
 await $('#topic option[value=exp-e09]').waitFor({state:'attached'});await $('#topic').waitFor();assert.equal(await $('#topic option').count(),25);
 await $('#topic').selectOption('exp-e09');await p.waitForURL(labPage('E09'));await loaded('E09');await $('#camera').waitFor();
 await click('#origin');await p.locator('h1').first().waitFor();
 {await click('.lesson-menu .jump');await click('.version.extra[href*="id=E09"]');await p.waitForURL(labPage('E09'));await loaded('E09');
   await click('#next a[href*="id=E10"]');await p.waitForURL(labPage('E10'));await loaded('E10')}
 await p.goto(home);await $('.sim-card').first().waitFor();await click('[data-tab=labs]');await click('[data-subject=電磁気]');
 await $('#search').fill('Ｗ－４');
 assert.equal(await contents(),0);assert.equal(await $('.direct-lab').count(),1);
 await $('#search').press('Enter');await p.waitForURL(labPage('W04'));await loaded('W04');await $('#scene').waitFor();
 report.outsideFilter=true;report.local=local;report.errors=errors;json('navigation',report);
 console.log('Catalog',report.all,'+ laboratory subset',report.lab,'code formats',rel.forms,'parents',rel.parents,'units',Object.keys(counts.units).length,'widths',report.widths.length,'errors',errors.length);
}).catch(e=>{console.error(e);process.exitCode=1});
