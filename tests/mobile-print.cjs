// Compare the same shutter instant against the original full-size canvas.
// node tests/isolated.cjs tests/mobile-print.cjs
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const url=new URL(process.argv[2]||require('node:url').pathToFileURL(path.resolve('旷野之翼.html')));
assert.ok(url.protocol==='file:'||url.hostname==='127.0.0.1');
url.searchParams.set('map','laoshan');
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true,offline:url.protocol==='file:'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:60000});
    await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&cam.place===6);
    const point=await p.evaluate(()=>{
      const b=group.find(o=>o.key===6&&o.visible&&World.eyeVisible(o,group));
      return [b.cx,b.cy];
    });
    await p.touchscreen.tap(...point);
    await p.waitForFunction(()=>!travel&&lock===6);
    for(const loseWorker of [false,true]){
      const stats=await p.evaluate(async lose=>{
        const r=World.field.renderer,gl=r.getContext(),t=clock;
        let resets=0,transferred=false;
        const ratio=r.setPixelRatio,send=Worker.prototype.postMessage;
        const before=[canvas.width,canvas.height];
        r.setPixelRatio=function(...args){resets++;return ratio.apply(this,args)};
        Worker.prototype.postMessage=function(m,...args){
          if(m?.frame?.pixels){
            transferred=true;
            if(lose){
              // The copy has already left the main thread when the worker fails.
              structuredClone(m,{transfer:args[0]});
              queueMicrotask(()=>this.onmessageerror());
              return;
            }
          }
          return send.call(this,m,...args);
        };
        const shot=World.expose(t,6,tele,false,()=>({}));
        r.setPixelRatio=ratio;
        const sameSize=canvas.width===before[0]&&canvas.height===before[1];
        const {dpr,frame,mm}=cam;
        cam.dpr=2048/cam.w;cam.frame=1;cam.mm=tele;
        r.setPixelRatio(cam.dpr);
        World.draw(t,World.flock(t),6,1,true);
        const reference=canvas.toDataURL('image/jpeg',.955);
        Object.assign(cam,{dpr,frame,mm});r.setPixelRatio(dpr);World.project();
        World.draw(t,World.flock(t),6,1,false,true);
        const photo=await shot.image;
        Worker.prototype.postMessage=send;
        async function sample(src){
          const img=new Image();img.src=src;await img.decode();
          const c=document.createElement('canvas');c.width=320;c.height=148;
          const ctx=c.getContext('2d');
          ctx.drawImage(img,0,0,c.width,c.height);
          return {pixels:ctx.getImageData(0,0,c.width,c.height).data,w:img.width,h:img.height};
        }
        const [a,b,thumb]=await Promise.all([sample(reference),sample(photo.src),sample(photo.thumb)]);
        const diff=x=>a.pixels.reduce((s,v,i)=>s+Math.abs(v-x.pixels[i]),0)/a.pixels.length;
        return {lose,transferred,resets,sameSize,dims:[b.w,b.h,thumb.w],error:diff(b),thumb:diff(thumb),gl:gl.getError()};
      },loseWorker);
      console.log('mobile print',JSON.stringify(stats));
      assert.ok(stats.transferred&&stats.sameSize);
      assert.equal(stats.resets,0);assert.equal(stats.gl,0);
      assert.deepEqual(stats.dims,[2048,946,360]);
      assert.ok(stats.error<3&&stats.thumb<6,'orientation, colour and crop must match the reference');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
