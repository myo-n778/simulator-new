/* Common laboratory notation. Each experiment owns its model, protocol and drawing. */
(() => {
  'use strict';
  const {sin,cos,tan,asin,acos,atan2,sqrt,hypot,abs,min,max,exp,log,floor,round,pow,PI} = Math;
  const tau=2*PI, rad=PI/180, g=9.8, clamp=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,f)=>a+(b-a)*f;
  function seq(n,fn){return Array.from({length:n},(_,i)=>fn(i))}
  function fmt(x,n=2){
    if(typeof x!=='number')return x??'—';
    if(!Number.isFinite(x))return x===Infinity?'∞':x===-Infinity?'−∞':'—';
    if(x===0||(abs(x)<1e-12&&n<6))return '0';
    if(abs(x)>999999||abs(x)<Math.min(.001,.5*10**(-n)))return x.toExponential(2).replace('e+','e');
    return String(+x.toFixed(n));
  }
  function random(seed){let t=(seed|0)>>>0;return ()=>{t=(Math.imul(1664525,t)+1013904223)>>>0;return t/4294967296}}
  function solve(fn,a,b,n=42){
    let left=fn(a);
    if(left===0)return a;
    for(let i=0;i<n;i++){let c=(a+b)/2,y=fn(c);if(y===0)return c;if(y*left>0)a=c;else b=c}
    return (a+b)/2;
  }
  function values(...v){return v}
  const r=(key,name,lo,hi,step,init,unit='')=>({key,name,lo,hi,step,init,unit,type:'range'});
  const c=(key,name,options,init=0)=>({key,name,options:typeof options==='string'?options.split('|'):options,init,type:'choice'});
  const action=(name,fn)=>({name,fn,type:'action'});
  const defs={};
  function lab(id,question,controls,def){
    if(defs[id]||!window.Experiments.find(x=>x.id===id))throw Error('実験番号を確認 '+id);
    if(!def.run||!def.quiz||!def.task||!def.formula||!def.note)throw Error('実験定義を確認 '+id);
    defs[id]={id,question,controls,...def};
  }
  function setup(def){return Object.fromEntries(def.controls.filter(x=>x.key).map(x=>[x.key,x.init]))}
  const palette={ink:'#f4f9ff',muted:'#b2cadf',grid:'#274358',base:'#0d2133',blue:'#73c5ff',hot:'#ff906f',gold:'#ffda76',green:'#64e2ba',pink:'#ff91bf',lilac:'#c5adff',cyan:'#71e6ee',wire:'#dae7f2',dark:'#081928',steel:'#577992'};
  window.Lab={...palette,defs,lab,r,c,action,setup,values,seq,fmt,solve,random,clamp,mix,
    sin,cos,tan,asin,acos,atan2,sqrt,hypot,abs,min,max,exp,log,floor,round,pow,PI,tau,rad,g};
})();
