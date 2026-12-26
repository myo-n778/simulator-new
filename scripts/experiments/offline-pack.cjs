// Build a standalone classroom copy. Never change the original lessons or replace a directory.
// Usage: node scripts/experiments/offline-pack.cjs "/absolute/path/to/a/new/directory"
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),out=process.argv[2];
assert(out&&path.isAbsolute(out)&&!fs.existsSync(out)&&fs.existsSync(path.dirname(out)),'Specify a new output directory');
const child=(a,b)=>!path.relative(a,b).startsWith('..');
assert(!child(root,fs.realpathSync(path.dirname(out))),'Output must be separate from the project');
const tree=['assets','3d','data','simulators'];
const files=['index.html','favicon.ico'];
for(const dir of tree){
  for(const child of fs.readdirSync(path.join(root,dir),{recursive:true})){
    if(child.split(path.sep).some(x=>x.startsWith('.')))continue;
    const file=path.join(dir,child);
    const st=fs.lstatSync(path.join(root,file));assert(!st.isSymbolicLink(),file);
    if(st.isFile()&&/\.(js|json|css|html|png|woff2|webp|svg|ico|jpg)$/i.test(file))files.push(file);
  }
}
const source=name=>fs.readFileSync(path.join(root,name));
const katex=ext=>'assets/vendor/katex-0.18.2.min.'+ext;
const css=source(katex('css')).toString(),js=source(katex('js')).toString();
assert(!/<\/script/i.test(js)&&!/<\/style/i.test(css));
const styles=css.replace(/url\((fonts\/[\w.-]+\.woff2)\)/g,(_,font)=>
  'url(data:font/woff2;base64,'+source('assets/vendor/'+font).toString('base64')+')');
assert(!/url\(fonts\//.test(styles));
function bundled(html){
  // Verify both original SRI hashes before including the exact local JS and the CSS with embedded fonts.
  const tag=/<link rel="stylesheet" href="\.\.\/\.\.\/assets\/vendor\/katex-[^"]+\.css" integrity="sha384-([^"]+)" crossorigin="anonymous">|<script src="\.\.\/\.\.\/assets\/vendor\/katex-[^"]+\.js" integrity="sha384-([^"]+)" crossorigin="anonymous"><\/script>/g;
  let count=0;
  const result=html.replace(tag,(line,a,b)=>{
    const expected=a||b,file=katex(a?'css':'js');
    assert.equal(crypto.createHash('sha384').update(source(file)).digest('base64'),expected,file);
    count++;return a?'<style>'+styles+'</style>':'<script>'+js+'</script>';
  });
  assert.equal(count,2);return result
}
const edits=new Map();
for(const name of ['index.html','Remake-function-graph.html']){
  const file='simulators/function-graph/'+name;
  edits.set(file,bundled(source(file).toString()))
}
// The original meter lab intentionally has no shared navigation in file mode.
// The portable copy contains the offline catalog and can use that same navigation.
const meter='simulators/meter-lab/index.html';
edits.set(meter,source(meter).toString().replace('if (location.protocol !== "file:") {','{'));
assert(edits.get(meter)!==source(meter).toString());
fs.mkdirSync(out);
for(const file of files){
  const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,edits.get(file)??source(file),{flag:'wx'});
}
fs.writeFileSync(path.join(out,'実験室を開く.html'),'<!doctype html><html lang="ja"><meta charset="utf-8"><title>物理実験室</title><meta http-equiv="refresh" content="0;url=./index.html#tab=labs"><a href="./index.html#tab=labs">実験室 134題を開く</a></html>');
console.log('Packaged',files.length,'site files and a laboratory shortcut, with',edits.size,'offline adaptations');
