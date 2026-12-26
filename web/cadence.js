// Every visible browser callback draws once. Only adjust the live preview,
// never the original photo, and never use movement as a signal to slow down.
const FramePace=(()=>{
  const standard=[1,.85,.7],sharp=[1,.9,.8];
  let scales=standard;
  let last=0,tier=0,auto=false,changed=false;
  let elapsed=0,count=0,slow=0,good=0,rest=0;
  let since=null,callbacks=0,peak=0,rate=0,trial=null,limited=false;
  let raisedAt=-Infinity,restoreAfter=0,menuRate=0;
  let requested=false,result=null,manual=null;
  // A mobile picker can itself start at 60, or a deep link can skip it.
  // Try a lighter HD preview once and restore it if nothing improves.
  let coldProbe=false,coldWindows=0,coldTested=false;
  function browserFrame(now){
    if(since===null||now<=since||now-since>1000){since=now;callbacks=0;return}
    if(++callbacks<32)return;
    rate=Math.round(callbacks*1000/(now-since));
    if(rate>=85&&rate<=250){
      peak=Math.max(peak,rate);
      if(rate>=Math.min(peak,120)*.94)limited=false;
    }
    since=now;callbacks=0;return rate;
  }
  // The normal render loop starts after map selection and loading. Sample
  // the lightweight picker too, without starting a second animation loop
  // in the field or leaving one running on an unattended home screen.
  function sampleMenu(){
    let n=0,id=requestAnimationFrame(sample);
    function sample(now){
      if(!document.hidden){
        const sample=browserFrame(now);
        if(sample)menuRate=Math.max(menuRate,sample);
      }
      if(++n<97)id=requestAnimationFrame(sample);
    }
    return ()=>{cancelAnimationFrame(id);since=null;callbacks=0};
  }
  function clear(){elapsed=count=slow=0}
  function pause(){
    last=good=coldWindows=0;
    clear();
  }
  function probe(withLight=false){
    if(!auto||trial||requested||(!withLight&&tier===scales.length-1))return false;
    pause();rest=0;requested=true;result=null;
    if(withLight)manual={start:null,first:null,n:0,light:null};
    return true;
  }
  // Only the explicit settings test holds the last 3D image. Let pending
  // GPU work drain, then measure callbacks without submitting new draws.
  // No light samples enter the game's FPS counter or its adaptive budget.
  function lightFrame(now){
    if(!manual||manual.light!==null)return false;
    manual.start??=now;
    if(now-manual.start<150)return true;
    if(manual.first===null){manual.first=now;return true}
    manual.n++;
    if(now-manual.first>=550){
      manual.light=Math.round(manual.n*1000/(now-manual.first));
      since=null;callbacks=rate=0;pause();
    }
    return true;
  }
  function cancelProbe(){
    if(!manual)return false;
    const resized=!!trial;
    if(trial)tier=trial.from;
    manual=trial=null;requested=false;rest=0;pause();
    return resized;
  }
  function configure(enabled,high=false,mobile=false){
    const next=high?sharp:standard;
    if(trial)tier=trial.from;
    trial=null;limited=false;raisedAt=-Infinity;restoreAfter=0;
    requested=false;result=manual=null;
    coldProbe=mobile&&high&&!coldTested&&!peak;
    if(auto!==enabled||next!==scales){auto=enabled;scales=next;tier=rest=0}
    changed=false;pause();
  }
  const samples=[];
  let prior=null,hz=0;
  function resetRate(){prior=null;hz=0;samples.length=0}
  function measure(now){
    if(prior!==null){
      const ms=now-prior;
      if(ms>250||ms<0)resetRate();
      else if(ms>0){
        samples.push(ms);
        if(samples.length>=32){
          samples.sort((a,b)=>a-b);
          const typical=samples[7];
          hz=Math.round(1000/typical);
          samples.length=0;
        }
      }
    }
    prior=now;
  }
  function frame(now,settled){
    if(now<last||now-last>250)pause();
    if(!last)last=now;
    const dt=now-last;last=now;changed=false;
    if(!auto||!settled||dt<=0||dt>145)return true;
    if(rest>0){rest-=dt;return true}
    elapsed+=dt;count++;
    if(dt>30)slow++;
    if(elapsed<1100)return true;
    const average=elapsed/count;
    // Aim for the fastest sustained browser rate up to 120. This is a
    // quality budget, not a cap: a faster display still gets every frame.
    const target=Math.min(120,peak);
    const near60=average>=15.8&&average<=17.6&&slow<=count*.04;
    coldWindows=near60?coldWindows+1:0;
    if(requested&&tier===scales.length-1){
      result={before:Math.round(1000/average),light:manual.light,after:null,improved:false};
      manual=null;requested=false;good=0;
    }else if(trial){
      const improved=average<=trial.ms*.92;
      result={before:Math.round(1000/trial.ms),after:Math.round(1000/average),improved,light:manual?.light};
      manual=null;
      if(!improved){tier=trial.from;changed=true;limited=true}
      trial=null;good=0;rest=1300;
    }else if((average>21.5||slow>count*.2)&&!requested){
      if(tier<scales.length-1){tier++;changed=true;rest=1300}
      good=0;
    }else if((requested||coldProbe&&!target&&coldWindows>=3||
      target&&average>1120/target&&!limited)&&tier<scales.length-1){
      // At half refresh a small step can still miss the next vsync.
      // Test the full available preview range once, then roll back if
      // the browser is capped or reducing pixel load did not help.
      // If trying a sharper tier immediately lost high refresh, leave the
      // working preview alone for a minute instead of resizing every 10 s.
      if(now-raisedAt<5000)restoreAfter=now+60000;
      trial={from:tier,ms:average};
      tier=requested||!target||average>=1550/target?scales.length-1:tier+1;
      coldTested=true;
      requested=coldProbe=false;
      changed=true;rest=350;good=0;
    }else if(average<(target?1040/target:17.7)&&slow<=count*.04){
      if(tier>0&&now>=restoreAfter&&++good>=7){tier--;changed=true;good=0;rest=1900;raisedAt=now}
    }else good=0;
    clear();
    return true;
  }
  // The host can change its refresh policy while the tab is in the background.
  function resume(){
    since=null;callbacks=rate=0;limited=false;pause();
  }
  return {configure,frame,pause,resume,measure,resetRate,browserFrame,sampleMenu,probe,lightFrame,cancelProbe,
    get sampling(){return manual?.light===null},
    get atMinimum(){return tier===scales.length-1},
    get probing(){return requested||!!trial},get result(){return result},
    get menuRate(){return menuRate},get rate(){return rate},get peak(){return peak},get hz(){return hz},get scale(){return scales[tier]},get changed(){return changed}};
})();
