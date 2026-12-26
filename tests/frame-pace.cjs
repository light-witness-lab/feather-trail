const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const fresh=ctx=>vm.runInNewContext(fs.readFileSync('web/cadence.js','utf8')+';FramePace',ctx);
for(const hz of [30,60,75,90,120,144,165,240]){
  const loop=fresh();
  for(const high of [true,false]){
    const frames=[];
    loop.configure(true,high);
    for(let i=0;i<10*hz;i++){
      const now=i*1000/hz;
      loop.measure(now);
      if(loop.frame(now,true))frames.push(now);
    }
    const rate=frames.length/10;
    assert.ok(Math.abs(rate-hz)<.2,'pacing at '+hz+' Hz: '+rate);
    assert.equal(loop.hz,hz);
    loop.resetRate();assert.equal(loop.hz,0);
    if(hz>=60)assert.equal(loop.scale,1,'healthy rendering stays sharp');
  }
}
const display=fresh();
let tick=0;
for(const hz of [120,60,90,144]){
  for(let i=0;i<96;i++)display.measure(tick+=(i%5?1:2)*1000/hz);
  assert.equal(display.hz,hz);
}
display.measure(tick+1200);assert.equal(display.hz,0);
const pace=fresh();
pace.configure(true);
let now=0;
const run=(count,ms,stable=true)=>{
  let changes=0;
  for(let i=0;i<count;i++){
    now+=ms;
    if(pace.frame(now,stable)&&pace.changed)changes++;
  }
  return changes;
};
assert.equal(run(400,33,false),0);
assert.equal(run(300,40,false),0);
assert.equal(run(3,40,true),0);
assert.equal(run(140,34,true),2);
assert.equal(pace.scale,.7);
pace.pause();now+=10000;
assert.equal(run(20,17,true),0);
assert.equal(run(30,17,true),0,'do not bounce on a short recovery');
assert.equal(run(1200,1000/60,true),2);assert.equal(pace.scale,1);
assert.equal(run(90,34,true),1);
pace.configure(true,true);
assert.equal(pace.scale,1);
assert.equal(run(140,34,true),2);assert.equal(pace.scale,.8);
assert.equal(run(1800,1000/75,true),2);assert.equal(pace.scale,1);
pace.configure(false);
assert.equal(run(500,50,true),0);assert.equal(pace.scale,1);
console.log('PASS display cadence, slow-frame response, idle, shutter, recovery and manual high quality');

// Use genuine callback intervals as input. These cases must never skip a
// draw or count a simulated second render as another displayed frame.
function phone(menuHz){
  const loop=fresh();
  let t=1;
  if(menuHz)for(let i=0;i<65;i++)loop.browserFrame(t+=1000/menuHz);
  loop.configure(true,true);
  function sample(hz,seconds,stable=true){
    let changes=0;
    for(let i=0;i<hz*seconds;i++){
      t+=1000/hz;
      loop.browserFrame(t);
      assert.ok(loop.frame(t,stable));
      if(loop.changed)changes++;
      loop.measure(t);
    }
    return changes;
  }
  function light(hz){
    const steps=hz*2;
    for(let i=0;i<steps&&loop.sampling;i++){
      t+=1000/hz;
      loop.browserFrame(t);
      assert.ok(loop.lightFrame(t));
    }
    assert.equal(loop.sampling,false);
    assert.equal(loop.lightFrame(t),false);
  }
  return {loop,sample,light};
}
const ordinary=phone(60);
assert.equal(ordinary.sample(60,10),0);
assert.equal(ordinary.loop.scale,1);
const locked=phone(120);
assert.equal(locked.loop.peak,120);
assert.equal(locked.sample(60,20),2,'one reversible test if the browser stays at 60');
assert.equal(locked.loop.scale,1);
assert.equal(locked.loop.hz,60);
const fast=phone(120);
assert.equal(fast.sample(120,2),0);
assert.equal(fast.sample(60,4,false),0,'ignore lens changes and shutter stalls');
fast.loop.pause();
assert.equal(fast.sample(60,1.3),1,'also assess the stationary map');
assert.equal(fast.loop.scale,.8);
assert.equal(fast.sample(120,3),0,'faster preview kept');
assert.equal(fast.loop.hz,120);
assert.equal(fast.sample(120,10),1,'recover native preview after sustained improvement');
assert.equal(fast.loop.scale,.9);
assert.equal(fast.sample(120,12),1);assert.equal(fast.loop.scale,1);
assert.equal(fast.sample(60,4,true),2,'cap while walking also restores resolution');
fast.loop.configure(false,true);
assert.equal(fast.sample(60,6),0,'desktop preview is unaffected');
console.log('PASS idle high-refresh, capped callbacks, shutter and preview recovery');

// Reproduce the real order: a light picker at 120, then a heavy scene
// already missing every other vsync from its very first drawn frame.
const pending=new Map();
let request=0,stamp=0;
const picker=fresh({document:{hidden:false},
  requestAnimationFrame:fn=>{pending.set(++request,fn);return request},
  cancelAnimationFrame:id=>pending.delete(id)});
const stop=picker.sampleMenu();
for(let i=0;i<68;i++){
  const fn=pending.get(request);pending.delete(request);fn(stamp+=1000/120);
}
stop();
assert.equal(pending.size,0);
assert.equal(picker.peak,120);
assert.equal(picker.hz,0,'never count a menu callback as a rendered game frame');
picker.configure(true,true);
for(let i=0;i<400;i++){
  stamp+=1000/(picker.scale<=.8?120:60);
  picker.browserFrame(stamp);
  assert.ok(picker.frame(stamp,true));
  picker.measure(stamp);
}
assert.equal(picker.rate,120);
assert.equal(picker.hz,120);
assert.equal(picker.scale,.8);
let changes=0;
for(let i=0;i<120*45;i++){
  stamp+=1000/(picker.scale<=.8?120:60);
  picker.browserFrame(stamp);
  if(picker.frame(stamp,true)&&picker.changed)changes++;
}
assert.equal(picker.scale,.8);
assert.equal(changes,2,'a failed promotion should not keep interrupting high refresh');
const near=phone(120);
assert.equal(near.sample(99,2),1);
assert.equal(near.loop.scale,.9);
assert.equal(near.sample(120,4),0);
assert.equal(near.loop.scale,.9);
const low=phone(60);
assert.equal(low.sample(30,6),2,'a stationary scene may also overload a 60 Hz phone');
assert.equal(low.loop.scale,.8);
console.log('PASS menu sampling, immediate half refresh, partial slowdown and idle overload');

// A cold direct entry can miss the picker sample altogether. Probe once,
// and restore sharpness if the host continues to deliver exactly 60 Hz.
const direct=phone(0);
direct.loop.configure(true,true,true);
assert.equal(direct.sample(60,20),2);
assert.equal(direct.loop.scale,1);
assert.equal(direct.loop.result.before,60);
assert.equal(direct.loop.result.after,60);
assert.equal(direct.loop.result.improved,false);
direct.loop.configure(true,true,true);
assert.equal(direct.sample(60,20),0,'do not repeat on orientation change');
assert.equal(direct.loop.probe(),true);
assert.equal(direct.loop.probe(),false);
assert.equal(direct.sample(60,1.3),1);
assert.equal(direct.sample(120,2),0);
assert.equal(direct.loop.result.after,120);
assert.equal(direct.loop.result.improved,true);
assert.equal(direct.loop.scale,.8);
assert.equal(direct.loop.probing,false);
assert.equal(direct.loop.probe(),false,'already at minimum preview scale');
assert.equal(locked.sample(60,10),0);
locked.loop.resume();
assert.equal(locked.sample(60,1.3),1,'recheck after foregrounding');
locked.sample(120,2);
assert.equal(locked.loop.scale,.8);
assert.equal(locked.loop.result.improved,true);
assert.equal(picker.menuRate,120);
console.log('PASS mobile startup, manual high-refresh test and background recovery');

// Even when the menu itself runs at 60, check the first sustained
// half-rate HD scene once. A permanently capped browser stays sharp.
for(const rate of [60,120]){
  const queue=[];
  const loop=fresh({document:{hidden:false},requestAnimationFrame:f=>queue.push(f),cancelAnimationFrame:()=>{}});
  const stop=loop.sampleMenu();
  let t=1;
  while(queue.length)queue.shift()(t+=1000/60);
  stop();
  assert.equal(loop.menuRate,60);
  loop.configure(true,true,true);
  let n=0;
  for(let i=0;i<460;i++){
    t+=1000/(loop.scale===1?60:rate);
    loop.browserFrame(t);
    if(loop.frame(t,true)&&loop.changed)n++;
  }
  assert.equal(loop.scale,rate===60?1:.8);
  assert.equal(n,rate===60?2:1);
}
for(const [light,preview] of [[60,60],[120,60],[120,120]]){
  const test=phone(0);
  assert.ok(test.loop.probe(true));
  test.light(light);
  assert.equal(test.loop.hz,0,'light callbacks are not displayed FPS');
  assert.equal(test.sample(60,1.2),1);
  test.sample(preview,2);
  const result=test.loop.result;
  assert.equal(result.light,light);
  assert.equal(result.before,60);
  assert.equal(result.after,preview);
  assert.equal(test.loop.scale,preview===60?1:.8);
}
const cancel=phone(0);
cancel.loop.probe(true);
assert.equal(cancel.loop.cancelProbe(),false);
assert.equal(cancel.loop.probing,false);
assert.equal(cancel.loop.lightFrame(123),false);
cancel.loop.probe(true);
cancel.light(120);
cancel.sample(60,1.2);
assert.equal(cancel.loop.scale,.8);
assert.equal(cancel.loop.cancelProbe(),true,'leaving the dialog must resize back');
assert.equal(cancel.loop.scale,1);
assert.equal(cancel.loop.result,null);
assert.ok(low.loop.atMinimum);
assert.ok(low.loop.probe(true),'light sampling still works at minimum');
low.light(120);
low.sample(30,1.3);
assert.equal(low.loop.result.light,120);
assert.equal(low.loop.result.before,30);
assert.equal(low.loop.result.after,null);
console.log('PASS 60 Hz picker, light vs rendered FPS, cancellation and minimum tier');
