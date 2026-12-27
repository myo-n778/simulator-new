// Run against a local server, or set SITE_URL to a local file URL (ending with a slash).
const {chromium,webkit}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base=new URL(process.env.SITE_URL||pathToFileURL(path.resolve(__dirname,'../..')+'/')).href;
const folder=process.env.SIM_RESULTS||require('node:os').tmpdir();
const prefix=process.env.PREFIX||'';
const write=(file,body)=>fs.writeFileSync(path.join(folder,prefix+file),body);
const json=(file,data)=>write(file+'.json',JSON.stringify(data,null,2)+'\n');
const labStart=new URL(base).hostname.endsWith('.pages.dev')?'':'index.html';
const labPage=id=>new URL('simulators/experiments/'+labStart+'?id='+id,base).href;
async function browser(fn){
  const b=process.env.WEBKIT?await webkit.launch({headless:true}):await chromium.launch({headless:true,channel:process.env.CHROME_CHANNEL||undefined});
  const errors=[];
  async function page(width=1360,height=850,opts={}){
    const p=await b.newPage({viewport:{width,height},...opts});
    p.setDefaultNavigationTimeout(30000);
    p.setDefaultTimeout(6500);p.on('pageerror',e=>errors.push([p.url(),String(e.stack||e).slice(0,420)]));
    p.on('console',m=>{if(m.type()==='error')errors.push([p.url(),m.text().slice(0,220)])});
    p.on('response',r=>{if(r.status()>=400)errors.push([p.url(),r.status(),r.url()])});
    p.on('requestfailed',r=>{if(!/aborted|cancelled|NSURLErrorCancelled|NSURLErrorDomain.*-999/i.test(r.failure()?.errorText||''))errors.push([p.url(),r.failure()?.errorText,r.url()])});
    return p;
  }
  try{await fn({page,errors,b})}finally{
    await b.close();
    if(errors.length){console.error('Browser errors:',errors.length,errors.slice(0,6));process.exitCode=1}
  }
}
module.exports={browser,base,folder,write,json,labPage,assert};
