const {browser,write,json,labPage,assert}=require('./runner.cjs');
const {Experiments}=require('./models.cjs');
browser(async({page,errors})=>{
 const p=await page(1024,768,{hasTouch:true,isMobile:true}),report=[];
 for(const {id} of Experiments.filter(e=>e.three)){
   await p.goto(labPage(id));
   if(id==='W28'){
     // 放出前の波面は半径0で正面と真上が重なる。展開してから4視点を比べる。
     assert.equal(await p.evaluate(()=>Bench.time),0);
     await p.locator('#sampleTime').click();
     assert(await p.evaluate(()=>Bench.time>0&&!Bench.u.playing));
   }
   const sel=p.locator('#scene'),r=await sel.boundingBox();
   assert(await p.locator('#camera').isVisible(),id+' no camera control');
   const state=async()=>p.evaluate(()=>({
     yaw:Bench.u.cam.yaw,pitch:Bench.u.cam.pitch,zoom:Bench.zoom,
     values:Bench.model.v,canvas:document.querySelector('#scene').toDataURL('image/jpeg',.92).split(',')[1]
   }));
   const init=await state(),views=[init];
   const [x,y]=[r.x+.18*r.width,r.y+.18*r.height];
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+89,y+35,{steps:5});await p.mouse.up();
   const drag=await state();
   assert(drag.canvas!==init.canvas&&drag.yaw!==init.yaw&&drag.pitch!==init.pitch,id+' drag unchanged');
   for(let [key,i] of [['front',0],['side',1],['top',2],['angle',3]]){
     await p.locator('#'+key).click();
     const v=await state();assert.deepEqual(v.values,init.values,id+' camera affected physics');
     if(i===3){assert(v.yaw===init.yaw&&v.pitch===init.pitch);continue}
     views.push(v)
   }
   assert.equal(new Set(views.map(x=>x.canvas)).size,4,id+' duplicated pose');
   await p.locator('#in').click();assert((await state()).zoom>1);
   await p.locator('#fit').click();assert.equal((await state()).zoom,1);
   const shot=await p.evaluate(async list=>{
     const c=document.createElement('canvas');c.width=4*425;c.height=232;const d=c.getContext('2d');
     for(let i=0;i<list.length;i++){
       const img=new Image();img.src='data:image/jpeg;base64,'+list[i];await img.decode();d.drawImage(img,425*i,0,425,232);
     }
     return c.toDataURL('image/jpeg',.95).split(',')[1]
   },views.map(v=>v.canvas));
   write('pose-'+id+'.jpg',Buffer.from(shot,'base64'));
   report.push({id,width:r.width,height:r.height,unique:4,dragRotated:true,zoomReset:true,viewChangesPhysics:false});
 }
 json('views',{report,errors});assert.equal(report.length,16);console.log(report.length+' experiments / '+report.length*4+' static views + drag / zoom / reset');
}).catch(e=>{console.error(e);process.exitCode=1})
