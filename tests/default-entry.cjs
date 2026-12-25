// The 5.0 mountain is the default; ?v=4 is the legacy fallback and a
// v=5 query must not leak 5.0 state into another map.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const server=require('../preview/server.cjs').createServer();
const cases=[
  ['day default','?map=shushan&season=summer',4,true,213],
  ['night default','?map=night&season=summer',5,true,213],
  ['legacy 4.0','?map=shushan&season=summer&v=4',4,false,262],
  ['explicit 5.0','?map=shushan&season=summer&v=5',4,true,213],
  ['laoshan ignores v=5','?map=laoshan&season=summer&v=5',6,false,null]
];
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    await new Promise(resolve=>server.listen(0,resolve));
    const base='http://127.0.0.1:'+server.address().port+'/';
    for(const [label,query,place,v5,peak] of cases){
      const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      try{
        await p.goto(base+query,{waitUntil:'domcontentloaded',timeout:120000});
        await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&(!dialog||!dialog.open),null,{timeout:120000});
        const state=await p.evaluate(()=>({place:cam.place,v5:!!Shushan.v5,peak:Shushan.peak}));
        assert.equal(state.place,place,label+' place');
        assert.equal(state.v5,v5,label+' world version');
        if(peak!==null)assert.equal(state.peak,peak,label+' peak');
        assert.deepEqual(errors,[]);
        console.log('PASS',label,state);
      }finally{await p.close()}
    }
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
