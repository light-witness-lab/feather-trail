// Local browser regression for the opt-in ?v=5 0.75x world.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const site=new URL(process.argv[2]);assert.equal(site.hostname,'127.0.0.1');
(async()=>{
  const browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:1100,height:720},serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(new URL('/?map=shushan&season=summer&v=5',site).href,{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!dialog.open,null,{timeout:120000});
    const data=await page.evaluate(()=>{
      const S=Shushan,out=[];
      const start={x:World.cam.x,z:World.cam.z,yaw:World.cam.yaw,entrance:World.cam.entrance};
      const entrance=S.entranceSpawn(22),spawnPlan=ParkRoute.plan(entrance.x,entrance.z,22);
      const features={};
      for(const n of ['入口前场铺装','入口主标识','入口服务亭牌','入口须知','入口花境','入口灯座'])features[n]=0;
      World.field.scene.traverse(o=>{if(o.name in features)features[o.name]++});
      for(let i=0;i<S.stations.length;i++){
        const s=S.stations[i],f=S.floor(s.x,s.z),t=S.trail(s.x,s.z,true);
        out.push({x:s.x,z:s.z,H:s.H,f,w:S.walkable(s.x,s.z),zone:S.zone(s.x,s.z),t,c:ParkRoute.clear(s.x,s.z,.24)});
      }
      const from=S.stations[22],bad=[];
      for(let i=0;i<S.stations.length;i++){
        const q=ParkRoute.plan(from.x,from.z,i),s=S.stations[i];
        if(!q||Math.hypot(q.at(-1)[0]-s.x,q.at(-1)[1]-s.z)>.6)bad.push(i);
      }
      const shuttleBad=[],rideBad=[];
      for(let i=0;i<S.stations.length;i++){
        const st=S.stations[i],h=Waypoint.shuttleStop(st);
        if(!h||Math.hypot(h.x-st.x,h.z-st.z)>128)shuttleBad.push(i);
        if(!ParkRoute.rideTo(from.x,from.z,[st.x,st.z],i))rideBad.push(i);
      }
      let ntree=0,canopy=0,ferns=0;
      for(const o of World.field.scene.children){if(o.name==='乔木')ntree+=o.count;if(o.name==='林冠')canopy+=o.count;if(o.name==='林下蕨丛')ferns+=o.count;}
      const c=World.cam;Object.assign(c,{x:from.x,z:from.z,y:1.62+S.floor(from.x,from.z)});
      let steps=0,stalled=0;const q=ParkRoute.plan(from.x,from.z,21);
      for(let t=0;t<420&&steps<q.length-1;t++){
        while(steps<q.length-1&&Math.hypot(q[steps][0]-c.x,q[steps][1]-c.z)<.8)steps++;
        if(steps>=q.length-1)break;
        c.yaw=Math.atan2(q[steps][0]-c.x,c.z-q[steps][1]);
        if(World.walk(0,1,1/30,false)<1e-5)stalled++;
      }
      const bb=S.zooBridge,bi=33,bp0=bb.pts[0],bp1=bb.pts[bb.pts.length-1];
      const bridgePlan=ParkRoute.planTo(bp0[0],bp0[1],bp1);
      const bridge={len:+bb.total.toFixed(0),n:bb.pts.length,rise:+(bb.ys[bi]-S.ground(bb.pts[bi][0],bb.pts[bi][1])).toFixed(1),
        floor:+(S.floor(bb.pts[bi][0],bb.pts[bi][1])-bb.ys[bi]).toFixed(2),plan:bridgePlan?bridgePlan.length:0};
      return {n:S.stations.length,peak:S.peak,floorPeak:S.floor(S.stations[5].x,S.stations[5].z),out,bridge,
        range:[Math.min(...S.stations.map(s=>s.H)),Math.max(...S.stations.map(s=>s.H))],
        names:S.stations.slice(12,20).map(s=>s.name),bad,ntree,canopy,ferns,
        route:+S.roadMetres.toFixed(0),bounds:[S.westEdge,S.bank(0),S.north,S.limit],tower:S.tower.x+','+S.tower.z,
        walked:{steps,stalled,stopped:steps>=q.length-1},shuttleBad,rideBad,
        start,entrance,spawnPlan:!!spawnPlan,spawnClear:World.clear(entrance.x,entrance.z,.35),features,
        gates:S.gateSites.length,avenue:S.roads.find(r=>r.name==='北门入口大道')?.width,
        approach:S.roads.find(r=>r.kind==='approach')?.width,southGate:S.southGate};
    });
    assert.deepEqual(errors,[]);
    assert.equal(data.n,44);assert.equal(data.peak,213);assert.equal(data.floorPeak,213);
    assert.deepEqual(data.names,['西岭远眺','山塝','北山塝','月季园','山冲','银杏路','塘稍小郢','苇荡渔音']);
    assert.deepEqual(data.range,[29.4,213]);assert.deepEqual(data.bad,[]);assert.equal(data.route,3059);
    assert.ok(data.ntree>=20000&&data.canopy>=80000&&data.ferns>=4000,'forest density');
    assert.ok(data.walked.steps>30&&data.walked.stalled===0,'walk '+JSON.stringify(data.walked));
    assert.deepEqual(data.shuttleBad,[],'shuttle stops');assert.deepEqual(data.rideBad,[],'bike routes');
    assert.equal(data.bridge.n,61);assert.ok(data.bridge.len>=360&&data.bridge.len<=380,'bridge length');assert.ok(data.bridge.rise>=12,'bridge deck');assert.equal(data.bridge.floor,0);assert.ok(data.bridge.plan>100,'bridge plan');
    for(const s of data.out){assert.ok(s.w&&s.zone!=null&&s.c&&Math.abs(s.f-s.H)<.15);assert.ok(s.t<2);}
    for(let i=0;i<44;i++)assert.ok(data.out[i].zone===i,i);
    assert.ok(data.tower);assert.ok(data.bounds[1]-data.bounds[0]===3880);
    assert.equal(data.start.entrance,22);
    assert.ok(Math.hypot(data.start.x-data.entrance.x,data.start.z-data.entrance.z)<.05,'default spawn is the forecourt entrance');
    assert.ok(Math.abs(data.start.yaw-data.entrance.yaw)<.001,'default spawn faces the gate');
    assert.ok(data.spawnPlan&&data.spawnClear,'entrance is path-plannable and clear');
    assert.equal(data.gates,3);assert.equal(data.avenue,8.4);assert.equal(data.approach,6.4);
    assert.equal(data.southGate.x,-74.17);assert.equal(data.southGate.z,551.1);
    for(const n of ['入口前场铺装','入口主标识','入口服务亭牌','入口须知'])assert.ok(data.features[n]>=3,n+' x3');
    assert.ok(data.features['入口灯座']>=12,'entrance lamps');
    assert.ok(data.features['入口花境']>=1,'entrance flower beds');
    await page.evaluate(()=>document.getElementById('minimap').click());
    await page.waitForSelector('#walkMap',{timeout:5000});
    assert.ok(await page.locator('#walkChart').isVisible());
    await page.click('#mapStops');
    await page.waitForSelector('[data-stop]',{timeout:5000});
    assert.equal(await page.locator('[data-stop]').count(),44,'station picker list');
    console.log('PASS Dashu 5.0 live: 44 stations, routes, walk, forest density, minimap',JSON.stringify({trees:data.ntree,canopy:data.canopy,ferns:data.ferns,route:data.route}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
