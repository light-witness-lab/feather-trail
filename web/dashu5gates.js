// 5.0 entrance architecture, rebuilt from real entrance photos rather than
// invented gate types. North: the grey four-column, three-bay stone archway
// at 雪霁山庄, whose frieze reads 蜀山森林公园. South: the narrow 望江西路
// lane beside 新华学院 with a timber guard booth and barrier. West: the
// 大蜀山西出入口 road gate with its blue tree sign, round kiosk and guard
// booth. Only north has a forecourt; the other two are compact road entries.
const Dashu5Gates=(()=>{
  function build({T,scene,night,season,texture,mesh,lambert,geometry,entryPath,soil,ground,paving,obstacles,occluders,grow,gateSites}){
    const {cos,sin,PI,abs,hypot,min,max}=Math;
    const site=i=>gateSites.find(s=>s.i===i);
    const N=site(22),S=site(23),W=site(24);
    if(!N||!S||!W)return;
    const place=(s,u,d)=>[s.x+u*cos(s.yaw)-d*sin(s.yaw),s.z+u*sin(s.yaw)+d*cos(s.yaw)];
    const surface=(s,u,d)=>{const q=place(s,u,d);return max(ground(q[0],q[1]),paving(q[0],q[1]));};
    const addObstacle=(s,u,d,r)=>{const q=place(s,u,d);obstacles.push({x:q[0],z:q[1],r});};
    const gateY=s=>ground(s.x,s.z);
    function gateGroup(s){
      const q=place(s,0,0),g=new T.Group();
      g.position.set(q[0],gateY(s),q[1]);g.rotation.y=-s.yaw;scene.add(g);return g;
    }
    // A prop group follows the gate's local u/d frame and sits on the actual
    // rendered surface (ground or raised paving), not on a fixed datum.
    function prop(s,g,u,d,dy=.08){
      const q=place(s,u,d),pg=new T.Group();
      pg.position.set(u,surface(s,u,d)+dy-gateY(s),d);g.add(pg);return pg;
    }
    function pave(s,name,u0,u1,d0,d1,mat,dy=.08,nu,nd){
      nu=nu||max(2,Math.ceil((u1-u0)/2.2));
      nd=nd||max(2,Math.ceil((d1-d0)/2.2));
      const p=[],uv=[],ix=[];
      for(let j=0;j<=nd;j++){
        const d=d0+(d1-d0)*j/nd;
        for(let k=0;k<=nu;k++){
          const u=u0+(u1-u0)*k/nu,q=place(s,u,d);
          p.push(q[0],surface(s,u,d)+dy,q[1]);uv.push(q[0]/3.6,q[1]/3.6);
        }
      }
      for(let j=0;j<nd;j++)for(let k=0;k<nu;k++){
        const a=j*(nu+1)+k;ix.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1);
      }
      return mesh(geometry(p,uv,ix),mat,name,false,scene);
    }
    function labelTexture(text,color){
      const key=text+'|'+color;
      if(labelCache.has(key))return labelCache.get(key);
      const c=document.createElement('canvas');c.width=1024;c.height=180;
      const q=c.getContext('2d');
      q.fillStyle=color;q.textAlign='center';q.textBaseline='middle';
      const chars=[...text],size=Math.min(145,Math.floor(980/chars.length));
      q.font=`bold ${size}px "Kaiti SC","STKaiti","Songti SC","Noto Serif CJK SC",serif`;
      chars.forEach((ch,i)=>q.fillText(ch,c.width*(i+.5)/chars.length,c.height*.53,size*1.15));
      const tex=texture(c);labelCache.set(key,tex);return tex;
    }
    const labelCache=new Map();
    function textPlane(g,name,text,u,y,d,w,h,color='#ffe8a6',back=false){
      const part=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:labelTexture(text,color),transparent:true,alphaTest:.16,side:T.DoubleSide,depthWrite:false}),name,false,g);
      part.position.set(u,y+h/2,d+(back?-.008:.008));
      if(back)part.rotation.y=PI;
      return part;
    }

    // ── shared small props ────────────────────────────────────────────────
    function notice(s,g,u,d,scale=1){
      const pg=prop(s,g,u,d);
      const board=new T.Group();board.scale.setScalar(scale);pg.add(board);
      const c=document.createElement('canvas');c.width=640;c.height=420;
      const q=c.getContext('2d');q.fillStyle='#1a392d';q.fillRect(0,0,640,420);
      q.strokeStyle='#c8a96b';q.lineWidth=6;q.strokeRect(6,6,628,408);
      q.fillStyle='#f8e5b0';q.textAlign='center';q.font='bold 54px sans-serif';q.fillText('入园须知',320,66);
      q.fillStyle='#d4dfca';q.font='30px sans-serif';q.textAlign='left';
      ['开放时间  6:00–18:00','森林防火  请勿携带火种','文明观鸟  不投喂 · 不惊扰','需要帮助  请联系值班人员'].forEach((t,k)=>q.fillText(t,58,132+k*62,540));
      const wood=lambert({color:0x4a392a});
      for(const x of [-1.05,1.05])mesh(new T.BoxGeometry(.12,2.15,.12),wood,'入口须知柱',false,board).position.set(x,1.075,0);
      mesh(new T.BoxGeometry(2.35,1.55,.12),wood,'入口须知框',false,board).position.set(0,1.65,0);
      const face=mesh(new T.PlaneGeometry(2.22,1.44),new T.MeshBasicMaterial({map:texture(c)}),'入口须知',false,pg);face.position.set(0,1.65,.07);
      const back=face.clone();back.rotation.y=PI;back.position.z=-.07;board.add(back);
      mesh(new T.BoxGeometry(2.55,.1,.3),lambert({color:0x3d382d}),'入口须知檐',false,board).position.y=2.52;
      addObstacle(s,u,d,.7*scale);
      return pg;
    }
    function lamp(s,g,u,d){
      const pg=prop(s,g,u,d);const metal=lambert({color:0x2d342f}),glow=lambert({color:0xffe0a3,emissive:night?0x8a5a26:0x3e2e16});
      mesh(new T.CylinderGeometry(.24,.31,.26,8),lambert({color:0x7e8078}),'入口灯座',false,pg).position.y=.13;
      mesh(new T.CylinderGeometry(.055,.08,3.35,8),metal,'入口灯杆',false,pg).position.y=1.9;
      mesh(new T.BoxGeometry(.55,.07,.1),metal,'入口灯臂',false,pg).position.y=3.52;
      for(const x of [-.22,.22]){
        mesh(new T.BoxGeometry(.21,.14,.21),glow,'入口灯罩',false,pg).position.set(x,3.44,0);
        mesh(new T.ConeGeometry(.24,.17,4),metal,'入口灯顶',false,pg).position.set(x,3.6,0);
      }
      addObstacle(s,u,d,.26);
    }
    function bench(s,g,u,d,yaw=0){
      const pg=prop(s,g,u,d);pg.rotation.y=yaw;
      const wood=lambert({color:0x5b4732}),metal=lambert({color:0x2f3731});
      mesh(new T.BoxGeometry(1.85,.12,.48),wood,'入口长凳',false,pg).position.y=.56;
      mesh(new T.BoxGeometry(1.85,.42,.09),wood,'入口长凳靠背',false,pg).position.set(0,.86,-.23);
      for(const x of [-.7,.7])mesh(new T.BoxGeometry(.12,.54,.4),metal,'入口长凳腿',false,pg).position.set(x,.28,0);
      addObstacle(s,u,d,.9);
    }
    function bin(s,g,u,d){
      const pg=prop(s,g,u,d);const metal=lambert({color:0x2e3730});
      mesh(new T.CylinderGeometry(.23,.27,.68,10),metal,'入口垃圾桶',false,pg).position.y=.44;
      mesh(new T.CylinderGeometry(.25,.25,.05,10),lambert({color:0xb09258}),'入口垃圾桶沿',false,pg).position.y=.81;
      addObstacle(s,u,d,.3);
    }
    function bed(s,g,u,d,w,dpt){
      const pg=prop(s,g,u,d);const stone=lambert({color:0xc0b69e}),earth=lambert({color:0x473a2c});
      mesh(new T.BoxGeometry(w,.26,dpt),earth,'入口花池土',false,pg).position.y=.22;
      for(const z of [-dpt/2,dpt/2])mesh(new T.BoxGeometry(w+.28,.32,.18),stone,'入口花池沿',false,pg).position.set(0,.18,z);
      for(const x of [-w/2,w/2])mesh(new T.BoxGeometry(.18,.32,dpt),stone,'入口花池沿',false,pg).position.set(x,.18,0);
      const tones=[0xe6b253,0xdf7873,0xf0d391,0xb58bd0,0xe58d57],n=max(4,Math.round(w*dpt*1.2));
      for(let k=0;k<n;k++){
        const fx=(k%5/4-.5)*(w-.55)+(k%2?0.1:-0.1),fz=(Math.floor(k/5)%3-1)*(dpt*.29);
        const fl=mesh(new T.IcosahedronGeometry(.13+(k%3)*.035,0),lambert({color:tones[k%tones.length]}),'入口花境',false,pg);
        fl.position.set(fx,.47+(k%2)*.03,fz);
      }
      addObstacle(s,u,d,min(w,dpt)*.5);
    }

    // ── NORTH: the real four-column, three-bay granite arch ───────────────
    // The geometry and proportions are transplanted from the accurate 4.0
    // north gate: 4.68/8.85 m column lines, 8.04 m inner posts, 5.91 m outer
    // posts, red 蜀山森林公园 calligraphy, yellow folding barriers in the
    // side bays, and the grey-brick 半边街 shopfront on the right.
    const gN=gateGroup(N);
    (function northArch(){
      const g=gN;
      const walls={p:[],c:[],ix:[]},rgb=new T.Color();
      const point=(u,h,v)=>[u,h,-v];
      function face(col,a,b,c,d){
        const n=walls.p.length/3;walls.p.push(...a,...b,...c,...d);walls.ix.push(n,n+1,n+2,n,n+2,n+3);
        rgb.setHex(col);for(let i=0;i<4;i++)walls.c.push(rgb.r,rgb.g,rgb.b);
      }
      function slab(col,u,y,v,w,h,d,top=w){
        const a=u-w/2,b=u+w/2,A=u-top/2,B=u+top/2,o=v-d/2,f=v+d/2,t=y+h;
        for(const z of [o,f])face(col,point(a,y,z),point(b,y,z),point(B,t,z),point(A,t,z));
        for(const [x,X] of [[a,A],[b,B]])face(col,point(x,y,o),point(x,y,f),point(X,t,f),point(X,t,o));
        face(col,point(A,t,o),point(B,t,o),point(B,t,f),point(A,t,f));
        if(y>.02)face(col,point(a,y,f),point(b,y,f),point(b,y,o),point(a,y,o));
      }
      function stop(u,v,r){addObstacle(N,u,-v,r);}
      const paper=0xebe2cd,ash=0xaeb8bb,light=0xcad1d1,tile=0x4a5354,iron=0x303d42,oak=0x92492b,teak=0x65371f,gold=0xeabe67,glass=0x48606a;
      const winter=season===3,cap=winter?0xf1f6fb:0x67716d;
      function stonePost(u,h,w){
        stop(u,0,w*.82);
        slab(0x6e7370,u,-.12,0,w*1.68,.38,w*1.78);
        slab(0x93999a,u,.26,0,w*1.5,.73,w*1.41,w*1.3);
        slab(light,u,.99,0,w*1.49,.16,w*1.49);
        slab(ash,u,1.15,0,w,h-1.15,w);
        for(const s of [-1,1]){
          slab(light,u+s*w*.394,1.25,-w*.5,.064,h-1.52,.044);
          slab(0x87887d,u+s*w*.317,1.32,-w*.5,.038,h-1.69,.029);
        }
        for(const y of [1.4,3.18,5.14]){
          slab(0x879194,u,y,-w*.5,w*.55,.073,.046);
          slab(light,u,y+.065,-w*.5,w*.3,.28,.048,.11);
        }
        slab(light,u,h-.12,0,w*1.19,.18,w*1.2);
        slab(0x797e7b,u,h+.06,0,w*1.03,.11,w*1.08);
        slab(light,u,h+.17,0,w*1.35,.17,w*1.34);
        slab(cap,u,h+.34,0,w*1.12,.46,w*1.06,w*.25);
      }
      for(const s of [-1,1]){
        stonePost(s*4.68,8.04,.97);stonePost(s*8.85,5.91,.79);
        const x=s*6.84;
        slab(ash,x,3.74,0,4.2,.28,.59);
        slab(light,x,4.05,0,4.2,.85,.34);
        slab(0x777d78,x,4.92,0,4.8,.19,.62);
        slab(light,x,5.11,0,5.52,.33,.93,5.75);
        slab(cap,x,5.44,0,5.81,.12,1.02);
        for(let i=-3;i<=3;i++)slab(0xa09f95,x+i*.4,4.13,-.2,.23,.68,.07);
        for(const u of [5.54,7.74]){
          slab(iron,s*u,0,-.36,.23,1,.26);slab(0xf2aa2e,s*u,.16,-.36,.24,.64,.28);
          stop(s*u,-.36,.18);
        }
        for(let i=0;i<8;i++)slab(0xebac2b,s*(5.63+i*.29),.21,-.36,.043,.61,.055);
        for(const y of [.23,.79])slab(0xf5b832,s*6.64,y,-.36,2.21,.06,.12);
      }
      slab(ash,0,4.89,0,10.42,.5,.78);
      slab(0x787973,0,5.37,0,10.33,.14,.87);
      slab(light,0,5.5,0,9.32,1.47,.53);
      slab(0x868783,0,6.95,0,10.63,.17,.78);
      slab(light,0,7.12,0,10.91,.36,1.01,11.64);
      slab(cap,0,7.48,0,11.72,.14,1.21);
      for(const y of [5.59,6.82])slab(ash,0,y,-.285,8.4,.053,.051);
      for(const s of [-1,1]){
        slab(ash,s*3.82,4.43,0,.73,.46,.51,1.56);
        slab(light,s*3.98,4.22,0,.47,.22,.52,.82);
        for(let i=0;i<4;i++)slab(0x787a72,s*(3.1+i*.22),5.14,-.394,.105,.125,.02);
      }
      // 半边街 shopfront on the right, exactly as in the 4.0 stone arch scene.
      {
        const x=12.48,v=-4.38;
        slab(0x81827c,x,-.32,v,6.6,4.13,4.52);
        slab(tile,x,.02,v,6.73,.48,4.56);
        slab(teak,x-3.35,1.05,v-.12,.17,1.86,2.95);
        slab(glass,x-3.45,1.16,v-.12,.09,1.63,2.8);
        for(let j=-4;j<=4;j++)slab(teak,x-3.51,1.16,v-.12+j*.31,.073,1.64,.051);
        for(const y of [1.42,2.53])slab(teak,x-3.51,y,v-.12,.079,.047,2.83);
        slab(light,x-3.43,.91,v-.12,.44,.17,3.16);
        slab(tile,x-3.43,2.98,v-.12,.44,.19,3.16);
        for(let i=-2;i<=2;i++){
          slab(teak,x+i*1.16,.13,v-2.27,1.09,3.16,.09);
          slab(glass,x+i*1.16,.53,v-2.34,.95,2.32,.08);
          for(const u of [-.23,.23])slab(teak,x+i*1.16+u,.54,v-2.4,.045,2.36,.05);
          for(const y of [1.02,2.42])slab(teak,x+i*1.16,y,v-2.4,.95,.051,.05);
        }
        for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++)stop(x+i,v+j,.6);
        for(const s of [-1,1]){
          for(const y of [0,1,2]){
            slab(light,x+s*3.21,3.75+y*.47,v,.41,.53,4.62-y*1.25);
            slab(tile,x+s*3.21,4.28+y*.47,v,.51,.1,4.95-y*1.25);
          }
          face(tile,point(x-3.21,4.9,v),point(x+3.21,4.9,v),
            point(x+3.21,3.72,v+s*2.86),point(x-3.21,3.72,v+s*2.86));
          slab(0x9f2017,x+s*2.39,2.66,v-2.72,.51,.68,.53,.41);
          slab(gold,x+s*2.39,2.62,v-2.72,.27,.06,.36);
        }
        slab(tile,x,3.59,v-2.84,6.58,.14,.15);
        slab(0x442113,x,2.68,v-2.5,2.96,.87,.15);
        textPlane(g,'半边街牌','半边街',x,2.78,6.975,2.39,.67,'#ffe8a6');
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(walls.p,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(walls.c,3));
      geo.setIndex(walls.ix);geo.computeVertexNormals();
      const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      mat.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 gatePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\ngatePos=position;');
        shader.fragmentShader='varying vec3 gatePos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 grain=gatePos.xz+vec2(-.27,.67)*gatePos.y;
          float mottling=sin(grain.x*2.17+cos(grain.y*1.8))*cos(grain.y*2.2);
          float sand=fract(52.982*fract(dot(floor(grain*44.),vec2(.06711,.00583))));
          diffuseColor.rgb*=.92+.11*mottling+.12*(sand-.5);`);
      };
      const arch=new T.Mesh(geo,mat);arch.name='北门牌坊';g.add(arch);occluders.push(arch);
      textPlane(g,'北门牌坊题字','蜀山森林公园',0,5.65,.32,7.56,1.17,'#ab271d');
      textPlane(g,'北门牌坊题字','蜀山森林公园',0,5.65,-.32,7.56,1.17,'#ab271d',true);
    })();

    // North forecourt: preserve the clean stone arrival square, now flanked by
    // the real archway, the 半边街 shopfront and 雪霁山庄 rather than a lonely
    // invented gate. The 8.4 m avenue / 5.4 m turnaround loop stay outside.
    (function northFront(){
      const g=gN,s=N,halfW=s.halfW,start=s.d0,d1=s.d1;
      const trim=lambert({color:0x807a6b,side:T.DoubleSide}),gilt=lambert({color:0xbfa065,side:T.DoubleSide});
      const inlay=lambert({color:0xc9c0a9,side:T.DoubleSide}),lane=lambert({map:soil,color:0xc9bea4,side:T.DoubleSide});
      pave(s,'入口前场铺装',-halfW,halfW,start,d1,entryPath,.078,16,12);
      pave(s,'入口前场边线',-halfW,halfW,d1-.32,d1,trim,.094,16,1);
      pave(s,'入口前场边线',-halfW,-halfW+.28,start,d1-.32,trim,.094,1,11);
      pave(s,'入口前场边线',halfW-.28,halfW,start,d1-.32,trim,.094,1,11);
      pave(s,'入口中轴铺装',-3.0,3.0,start,d1-.32,lane,.084,4,11);
      pave(s,'入口中轴镶边',-3.2,-3.0,start,d1-.32,gilt,.088,1,11);
      pave(s,'入口中轴镶边',3.0,3.2,start,d1-.32,gilt,.088,1,11);
      const inD=start+6.6;
      pave(s,'入口中轴石',-2.35,2.35,inD-2.35,inD+2.35,inlay,.098,2,2);
      for(const [u0,u1,dd0,dd1] of [[-2.45,-2.35,inD-2.45,inD+2.45],[2.35,2.45,inD-2.45,inD+2.45],[-2.45,2.45,inD-2.45,inD-2.35],[-2.45,2.45,inD+2.35,inD+2.45]])pave(s,'入口中轴石边',u0,u1,dd0,dd1,gilt,.102,1,1);
      // Lamps and sight lines.
      for(const [u,d] of [[-6.1,10.4],[6.1,10.4],[-8.6,22.4],[8.6,22.4]])lamp(s,g,u,d);
      notice(s,g,6.3,8.2);
      bench(s,g,9.0,13.4,-PI/2);bench(s,g,-8.2,15.8,PI/2);
      bin(s,g,7.8,10.1);bin(s,g,-7.0,9.4);
      // Low planted beds where the older empty-plaza edges sit.
      bed(s,g,-12.7,17.8,4.0,4.3);bed(s,g,12.5,18.0,4.0,4.3);
      // Stone balls and the real folding barriers occupy the side bays only;
      // the carriageway stays clear.
      for(const [u,d,r] of [[-8.1,2.0,.32],[8.1,2.0,.32],[-9.9,4.7,.3],[9.9,4.7,.3]]){
        const pg=prop(s,g,u,d,.078);
        mesh(new T.CylinderGeometry(.31,.38,.22,10),lambert({color:0xa9a99f}),'北门石球座',false,pg).position.y=.11;
        mesh(new T.SphereGeometry(r,10,8),lambert({color:0xc4c2b7}),'北门石球',false,pg).position.y=.44;
        addObstacle(s,u,d,.45);
      }
      // 雪霁山庄: the dark-timber, grey-tile restaurant directly beside the
      // arch. Simple massing is enough to replace the former empty lawn.
      const lodge=prop(s,g,-14.6,2.6,.078);
      {
        const wood=lambert({color:0x5b3927}),plaster=lambert({color:0xcfc0a6}),tileMat=lambert({color:0x3f4945}),dark=lambert({color:0x24302c}),redMat=lambert({color:0x8e3a2d}),goldMat=lambert({color:0xc4a05c});
        mesh(new T.BoxGeometry(7.8,.65,4.6),lambert({color:0x868071}),'雪霁山庄台基',false,lodge).position.y=.32;
        mesh(new T.BoxGeometry(7.2,2.4,4.0),plaster,'雪霁山庄底层',false,lodge).position.y=1.85;
        mesh(new T.BoxGeometry(7.25,2.15,4.05),wood,'雪霁山庄二层',false,lodge).position.y=4.1;
        // timber posts, dark windows and a horizontal sign board
        for(const x of [-3.3,-1.1,1.1,3.3])for(const z of [-2.02,2.02])mesh(new T.BoxGeometry(.19,4.4,.19),wood,'雪霁山庄木柱',false,lodge).position.set(x,3.0,z);
        const signX=.1;
        mesh(new T.BoxGeometry(3.4,.74,.17),dark,'雪霁山庄匾',false,lodge).position.set(signX,3.42,2.09);
        textPlane(lodge,'雪霁山庄匾','雪霁山庄',signX,3.43,2.19,3.0,.63,'#ead39a');
        for(const x of [-2.3,.8,2.5]){
          mesh(new T.BoxGeometry(1.28,1.0,.08),dark,'雪霁山庄窗',false,lodge).position.set(x,2.15,2.055);
          for(let k=-1;k<=1;k++)mesh(new T.BoxGeometry(.055,1.0,.055),wood,'雪霁山庄窗棂',false,lodge).position.set(x+k*.38,2.15,2.11);
          mesh(new T.BoxGeometry(1.42,.11,.25),wood,'雪霁山庄窗台',false,lodge).position.set(x,1.6,2.16);
        }
        // dark double door
        mesh(new T.BoxGeometry(1.35,2.1,.1),dark,'雪霁山庄门',false,lodge).position.set(.1,1.55,2.06);
        for(const x of [-.34,.34])mesh(new T.BoxGeometry(.08,2.0,.07),goldMat,'雪霁山庄门把',false,lodge).position.set(x,1.55,2.13);
        // two-tier hipped tile roof; ridge runs along the facade
        for(const sd of [-1,1]){
          const slope=mesh(new T.BoxGeometry(8.6,.19,2.9),tileMat,'雪霁山庄瓦顶',false,lodge);
          slope.position.set(0,6.18,sd*1.24);slope.rotation.x=sd*.42;
          mesh(new T.BoxGeometry(8.8,.12,.18),lambert({color:0x2c3835}),'雪霁山庄瓦檐',false,lodge).position.set(0,5.38,sd*2.55);
        }
        mesh(new T.BoxGeometry(8.75,.24,.33),lambert({color:0x2c3835}),'雪霁山庄屋脊',false,lodge).position.y=6.88;
        for(const x of [-3.95,3.95])mesh(new T.BoxGeometry(.15,1.2,.7),tileMat,'雪霁山庄山墙',false,lodge).position.set(x,5.9,0);
        // small red lantern pair at the entrance
        for(const x of [-1.15,1.35])mesh(new T.SphereGeometry(.21,8,6),redMat,'雪霁山庄灯笼',false,lodge).position.set(x,3.15,2.36);
        addObstacle(s,-14.6,2.6,4.4);
      }
      // A handful of trees just beyond the paving, replacing the cleared lawn
      // edges while keeping the arch view open.
      for(const [u,d,h,r] of [[-18.2,9.5,10.5,.24],[-18.4,17,11.5,.24],[-17.7,27,11,.24],[17.6,12.5,10.5,.24],[17.8,24.5,11.5,.24],[17.8,35,10.5,.24],[-8.0,37,10,.22],[8.0,37,10,.22],[-8.8,46,9.5,.22],[8.8,46,10,.22]]){
        const q=place(s,u,d);grow(q[0],q[1],h,r);
      }
      if(night){const warm=new T.PointLight(0xffc98a,38,26,1.8);warm.name='入口暖光';warm.position.set(0,4.4,inD);g.add(warm);}
    })();

    // ── SOUTH: 望江西路 lane beside 新华学院 ─────────────────────────────
    // Real photo (2020): no archway. A timber guard booth on a stone base at
    // the right, a blue pop-up canopy at the left, green iron railings, and
    // a small sign at the mouth of the narrow climbing lane.
    const gS=gateGroup(S);
    (function southEntry(){
      const g=gS,s=S;
      const trim=lambert({color:0x7d7c72,side:T.DoubleSide});
      pave(s,'入口前场铺装',-5.4,5.4,3.2,7.8,entryPath,.078,8,4);
      pave(s,'入口前场边线',-5.4,5.4,7.5,7.8,trim,.094,8,1);
      pave(s,'入口前场边线',-5.4,-5.12,3.2,7.5,trim,.094,1,4);
      pave(s,'入口前场边线',5.12,5.4,3.2,7.5,trim,.094,1,4);
      // Brown timber booth on a stone plinth at the right of the lane.
      const booth=prop(s,g,5.05,4.45,.078);
      {
        const base=lambert({color:0x8c887b}),wood=lambert({color:0x5a3828}),wood2=lambert({color:0x70462e}),glass=lambert({color:0x1f2d2c}),tileM=lambert({color:0x38403c});
        mesh(new T.BoxGeometry(3.15,.38,2.7),base,'南门岗亭台基',false,booth).position.y=.19;
        mesh(new T.BoxGeometry(2.7,2.35,2.2),wood,'南门岗亭墙',false,booth).position.y=1.48;
        for(const y of [.72,1.24,2.24])mesh(new T.BoxGeometry(2.72,.055,2.23),wood2,'南门岗亭木线',false,booth).position.y=y;
        mesh(new T.BoxGeometry(1.18,.86,.07),glass,'南门岗亭窗',false,booth).position.set(-.43,1.95,1.12);
        for(const x of [-1.06,.2])mesh(new T.BoxGeometry(.075,.95,.09),wood2,'南门岗亭窗框',false,booth).position.set(x,1.95,1.15);
        for(const y of [1.49,2.4])mesh(new T.BoxGeometry(1.32,.075,.09),wood2,'南门岗亭窗框',false,booth).position.set(-.43,y,1.15);
        mesh(new T.BoxGeometry(.46,.06,1.1),wood2,'南门岗亭窗台',false,booth).position.set(-.43,1.58,1.24);
        mesh(new T.BoxGeometry(1.32,.48,.045),lambert({color:0xe2dbc6}),'南门岗亭告示',false,booth).position.set(-.43,2.24,1.135);
        mesh(new T.BoxGeometry(.62,1.95,.08),glass,'南门岗亭门',false,booth).position.set(.82,1.45,1.115);
        mesh(new T.BoxGeometry(.07,2.0,.1),wood2,'南门岗亭门框',false,booth).position.set(1.17,1.45,1.14);
        for(const sd of [-1,1]){
          const slope=mesh(new T.BoxGeometry(3.52,.16,1.74),tileM,'南门岗亭瓦顶',false,booth);
          slope.position.set(0,3.23,sd*.69);slope.rotation.x=sd*.5;
          mesh(new T.BoxGeometry(3.7,.12,.16),lambert({color:0x2a322e}),'南门岗亭檐口',false,booth).position.set(0,2.78,sd*1.28);
        }
        mesh(new T.BoxGeometry(3.62,.2,.28),lambert({color:0x2a322e}),'南门岗亭屋脊',false,booth).position.y=3.67;
        mesh(new T.BoxGeometry(1.25,.42,.12),lambert({color:0x26372f}),'南门岗亭牌框',false,booth).position.set(-.43,2.95,1.18);
        textPlane(booth,'南门岗亭牌','值班室',-.43,2.97,1.25,1.12,.36,'#f1dfad');
        addObstacle(s,5.05,4.45,2.05);
      }
      // Blue pop-up canopy at the left (as seen in the actual entrance).
      const canopy=prop(s,g,-3.9,5.0,.078);
      {
        const pole=lambert({color:0x343c3e}),blue=lambert({color:0x2c62a3});
        for(const x of [-1.35,1.35])for(const z of [-1.25,1.25])mesh(new T.CylinderGeometry(.034,.04,2.44,6),pole,'南门蓝棚杆',false,canopy).position.set(x,1.22,z);
        const top=new T.Mesh(new T.ConeGeometry(2.42,.72,4),blue);top.name='南门蓝色遮阳棚';top.rotation.y=PI/4;top.position.y=2.72;canopy.add(top);
        for(const sd of [-1,1]){
          mesh(new T.BoxGeometry(3.06,.17,.055),blue,'南门蓝棚沿',false,canopy).position.set(0,2.4,sd*1.34);
          mesh(new T.BoxGeometry(.055,.17,2.7),blue,'南门蓝棚沿',false,canopy).position.set(sd*1.51,2.4,0);
        }
        mesh(new T.BoxGeometry(1.6,.08,.72),lambert({color:0x9a8a6e}),'南门临时服务桌',false,canopy).position.set(0,.82,.15);
        for(const x of [-.68,.68])mesh(new T.BoxGeometry(.08,.8,.6),pole,'南门临时服务桌腿',false,canopy).position.set(x,.4,.15);
        addObstacle(s,-3.9,5.0,1.75);
      }
      // Green iron railing along the left shoulder of the lane.
      const rail=prop(s,g,-2.82,1.9,.078);
      {
        const green=lambert({color:0x2d5b46});
        for(let k=0;k<7;k++)mesh(new T.BoxGeometry(.055,1.28,.055),green,'南门绿色铁栅',false,rail).position.set(0,.72,-1.2+k*.4);
        for(const y of [.14,1.3])mesh(new T.BoxGeometry(.07,.06,2.7),green,'南门绿色铁栅横梁',false,rail).position.y=y;
        addObstacle(s,-2.82,1.9,.35);
      }
      // South gate name board at the left of the approach.
      const sign=prop(s,g,-3.4,7.45,.078);
      sign.scale.setScalar(.86);
      {
        const wood=lambert({color:0x45372a});
        for(const x of [-1.0,1.0])mesh(new T.BoxGeometry(.13,2.25,.13),wood,'南门标识柱',false,sign).position.set(x,1.125,0);
        mesh(new T.BoxGeometry(2.55,1.0,.15),lambert({color:0x173a2f}),'南门标识牌',false,sign).position.y=1.92;
        const c=document.createElement('canvas');c.width=768;c.height=320;const q=c.getContext('2d');
        q.fillStyle='#173a2f';q.fillRect(0,0,768,320);q.strokeStyle='#c4a361';q.lineWidth=6;q.strokeRect(7,7,754,306);
        q.textAlign='center';q.textBaseline='middle';q.fillStyle='#f4e1a9';
        q.font='bold 122px "Kaiti SC","STKaiti","Songti SC",serif';q.fillText('南 门',384,126);
        q.font='38px sans-serif';q.fillStyle='#cbd8c3';q.fillText('大蜀山国家森林公园 · 望江西路',384,244,690);
        const mat=new T.MeshBasicMaterial({map:texture(c)});
        const pl=mesh(new T.PlaneGeometry(2.38,.92),mat,'南门标识牌面',false,sign);pl.position.set(0,1.92,.082);
        const bk=pl.clone();bk.rotation.y=PI;bk.position.z=-.082;sign.add(bk);
        addObstacle(s,-3.4,7.45,.8);
      }
      lamp(s,g,-5.5,6.5);lamp(s,g,6.35,7.4);
      bench(s,g,3.25,2.25,-PI/2);bin(s,g,2.95,6.35);
      // Dense tree edge close to the lane; the real south gate is tucked into
      // the canopy rather than standing in a cleared square.
      for(const [u,d,h,r] of [[-7.3,2.1,10.5,.24],[7.5,10.5,11,.24],[-7.5,10.9,10.5,.24],[6.9,12.2,11,.24],[-7.8,13.0,11,.24],[8.0,3.8,9.7,.21]]){
        const q=place(s,u,d);grow(q[0],q[1],h,r);
      }
      if(night){const warm=new T.PointLight(0xffc98a,30,22,1.9);warm.name='入口暖光';warm.position.set(0,4.1,6.0);g.add(warm);}
    })();

    // ── WEST: 大蜀山西出入口 ─────────────────────────────────────────────
    // Real photo: blue 大蜀山 / 西出入口 tree sign at left, a round roofed
    // sentry kiosk and a small grey guard booth behind it, a yellow barrier
    // arm at the right, green rails and a sign board. No ceremonial arch.
    const gW=gateGroup(W);
    (function westEntry(){
      const g=gW,s=W;
      const trim=lambert({color:0x72746c,side:T.DoubleSide});
      pave(s,'入口前场铺装',-5.4,5.4,3.2,8.5,entryPath,.078,8,4);
      pave(s,'入口前场边线',-5.4,5.4,8.2,8.5,trim,.094,8,1);
      pave(s,'入口前场边线',-5.4,-5.12,3.2,8.2,trim,.094,1,4);
      pave(s,'入口前场边线',5.12,5.4,3.2,8.2,trim,.094,1,4);
      // Big tree and the blue two-line entrance sign mounted on its trunk.
      {
        const q=place(s,-4.9,7.15);grow(q[0],q[1],10.5,.31);
        const sg=prop(s,g,-4.9,7.45,.078);
        mesh(new T.BoxGeometry(1.9,1.15,.075),lambert({color:0x163e6a}),'西入口蓝牌背板',false,sg).position.y=2.28;
        const c=document.createElement('canvas');c.width=640;c.height=400;const q2=c.getContext('2d');
        q2.fillStyle='#1d5ba0';q2.fillRect(0,0,640,400);
        q2.strokeStyle='#e4edf2';q2.lineWidth=10;q2.strokeRect(10,10,620,380);
        q2.fillStyle='#ffffff';q2.textAlign='center';q2.textBaseline='middle';
        q2.font='bold 126px "Hiragino Sans GB","Microsoft YaHei",sans-serif';q2.fillText('大蜀山',320,124,560);
        q2.font='bold 104px "Hiragino Sans GB","Microsoft YaHei",sans-serif';q2.fillText('西出入口',320,268,560);
        const mat=new T.MeshBasicMaterial({map:texture(c)});
        const pl=mesh(new T.PlaneGeometry(1.76,1.08),mat,'西入口蓝牌',false,sg);pl.position.set(0,2.28,.043);
        const bk=pl.clone();bk.rotation.y=PI;bk.position.z=-.043;sg.add(bk);
        addObstacle(s,-4.9,7.15,.55);
      }
      // Round dark sentry kiosk at the left, with a conical roof.
      const round=prop(s,g,-5.25,1.4,.078);
      {
        const base=lambert({color:0x77786f}),wall=lambert({color:0x5e6159}),dark=lambert({color:0x263234}),roofM=lambert({color:0x303b37});
        mesh(new T.CylinderGeometry(1.62,1.7,.28,12),base,'西入口圆岗亭台基',false,round).position.y=.14;
        mesh(new T.CylinderGeometry(1.34,1.43,2.45,12),wall,'西入口圆岗亭',false,round).position.y=1.5;
        mesh(new T.CylinderGeometry(1.355,1.37,.78,12),dark,'西入口圆岗亭窗带',false,round).position.y=2.02;
        for(let k=0;k<6;k++){const a=k*PI/3;mesh(new T.BoxGeometry(.09,.82,.09),wall,'西入口圆岗亭窗棂',false,round).position.set(cos(a)*1.36,2.02,sin(a)*1.36);}
        mesh(new T.BoxGeometry(.68,1.75,.08),dark,'西入口圆岗亭门',false,round).position.set(-.65,1.08,.99);
        mesh(new T.CylinderGeometry(.16,.38,.52,12),wall,'西入口圆岗亭檐座',false,round).position.y=2.93;
        mesh(new T.ConeGeometry(2.12,.95,12),roofM,'西入口圆岗亭瓦顶',false,round).position.y=3.67;
        mesh(new T.SphereGeometry(.14,8,6),roofM,'西入口圆岗亭顶珠',false,round).position.y=4.22;
        addObstacle(s,-5.25,1.4,1.85);
      }
      // Small light-grey guard booth in front of the round kiosk.
      const guard=prop(s,g,-4.0,4.6,.078);
      {
        const pale=lambert({color:0xb8b9b0}),dark=lambert({color:0x253235}),roofM=lambert({color:0x3b4540});
        const c=document.createElement('canvas');c.width=512;c.height=96;const q=c.getContext('2d');q.fillStyle='#20372f';q.fillRect(0,0,512,96);q.fillStyle='#f5e5b3';q.font='bold 64px sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('西入口门亭',256,49,460);
        mesh(new T.BoxGeometry(2.35,.24,2.12),lambert({color:0x83857d}),'西入口门亭台基',false,guard).position.y=.12;
        mesh(new T.BoxGeometry(2.05,2.38,1.84),pale,'西入口门亭',false,guard).position.y=1.43;
        mesh(new T.BoxGeometry(1.15,.82,.07),dark,'西入口门亭窗',false,guard).position.set(-.32,1.96,.95);
        for(const x of [-.94,.3])mesh(new T.BoxGeometry(.07,.92,.09),pale,'西入口门亭窗框',false,guard).position.set(x,1.96,.99);
        for(const y of [1.52,2.4])mesh(new T.BoxGeometry(1.32,.07,.09),pale,'西入口门亭窗框',false,guard).position.set(-.32,y,.99);
        mesh(new T.BoxGeometry(.6,1.95,.07),dark,'西入口门亭门',false,guard).position.set(.68,1.35,.95);
        mesh(new T.BoxGeometry(2.5,.16,2.26),roofM,'西入口门亭平顶',false,guard).position.y=2.71;
        mesh(new T.BoxGeometry(1.62,.3,.09),lambert({color:0x183a30}),'西入口门亭牌框',false,guard).position.set(0,2.87,1.07);
        const plate=mesh(new T.PlaneGeometry(1.52,.25),new T.MeshBasicMaterial({map:texture(c)}),'西入口门亭牌',false,guard);plate.position.set(0,2.87,1.125);
        addObstacle(s,-4.0,4.6,1.42);
      }
      // Yellow barrier arm (raised) in its cabinet at the right of the lane.
      const barrier=prop(s,g,3.25,5.0,.078);
      {
        const yellow=lambert({color:0xe2ad25}),dark=lambert({color:0x2f322f}),metal=lambert({color:0x5c6059});
        mesh(new T.BoxGeometry(.62,1.18,.48),metal,'西入口道闸机箱',false,barrier).position.y=.59;
        mesh(new T.BoxGeometry(.68,.16,.54),dark,'西入口道闸顶盖',false,barrier).position.y=1.22;
        mesh(new T.BoxGeometry(.16,2.55,.13),yellow,'西入口道闸',false,barrier).position.set(-.46,2.47,0);
        for(const y of [1.6,2.45,3.25])mesh(new T.BoxGeometry(.167,.28,.137),dark,'西入口道闸反光条',false,barrier).position.set(-.46,y,0);
        addObstacle(s,3.25,5.0,.6);
      }
      // Green fence along the right-hand boundary of the lane.
      const fence=prop(s,g,4.62,4.9,.078);
      {
        const green=lambert({color:0x2e5743});
        for(const z of [-4.0,-2.0,0,2.0,4.0])mesh(new T.BoxGeometry(.09,1.65,.09),green,'西入口绿色围栏柱',false,fence).position.set(0,.83,z);
        for(const y of [.28,.94,1.58])mesh(new T.BoxGeometry(.07,.065,8.1),green,'西入口绿色围栏横梁',false,fence).position.y=y;
        for(let k=0;k<9;k++)mesh(new T.BoxGeometry(.045,1.45,.045),green,'西入口绿色围栏栅条',false,fence).position.set(0,.83,-3.6+k*.9);
        addObstacle(s,4.62,4.9,1.0);
      }
      notice(s,g,3.35,7.85,.72);
      bench(s,g,3.25,2.1,-PI/2);bin(s,g,3.15,6.45);
      lamp(s,g,-6.2,7.8);lamp(s,g,6.15,7.95);
      // The entrance is inside thick woodland on both sides.
      for(const [u,d,h,r] of [[-7.4,2.0,10.5,.24],[7.5,2.4,10.5,.24],[-7.7,10.5,11,.24],[7.7,11.1,11,.24],[-7.8,14.0,11,.24],[7.8,15.0,10.5,.24]]){
        const q=place(s,u,d);grow(q[0],q[1],h,r);
      }
      if(night){const warm=new T.PointLight(0xffc98a,30,22,1.9);warm.name='入口暖光';warm.position.set(0,4.1,5.8);g.add(warm);}
    })();

    return {north:true,south:true,west:true};
  }
  return {build};
})();
