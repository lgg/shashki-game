const ShashkiEngine = (function createEngine() {
  const C={W:420,H:720,playerY:525,minLanes:3,maxLanes:12};
  const profiles={easy:{count:1.55,speed:210,max:330,accel:1.1},normal:{count:2.55,speed:280,max:410,accel:1.6},hard:{count:4.15,speed:335,max:475,accel:2.2}};
  const cars=[
    {id:"compact",name:"City Compact",style:"Компакт",width:.60,length:64,move:.17,drift:.47,hp:3,color:"#a6b0bd"},
    {id:"sedan",name:"Lada Priora 2",style:"Седан",width:.68,length:76,move:.19,drift:.50,hp:3,color:"#23282c"},
    {id:"granta",name:"Lada Granta",style:"Седан",width:.68,length:74,move:.18,drift:.49,hp:3,color:"#e5e8e8"},
    {id:"sport",name:"M5 · F90",style:"Спортседан",width:.71,length:81,move:.16,drift:.46,hp:3,color:"#334b68"},
    {id:"suv",name:"G-Class · 63",style:"Внедорожник",width:.78,length:84,move:.23,drift:.54,hp:4,color:"#22252a"},
    {id:"cyber",name:"Cybertruck",style:"Электропикап",width:.81,length:92,move:.23,drift:.54,hp:4,color:"#b9c3c6"},
    {id:"porsche",name:"911 · GT",style:"Спорткупе",width:.70,length:75,move:.15,drift:.45,hp:3,color:"#b9bdc1"},
    {id:"ferrari",name:"F8 · Rosso",style:"Суперкар",width:.72,length:77,move:.16,drift:.45,hp:3,color:"#d62a37"},
    {id:"gtr",name:"GT-R · R35",style:"Спорткупе",width:.73,length:80,move:.16,drift:.47,hp:3,color:"#e8e8e1"},
    {id:"supra",name:"Supra · A90",style:"Спорткупе",width:.70,length:75,move:.16,drift:.46,hp:3,color:"#d3a13a"},
    {id:"van",name:"Газель · 3302",style:"Фургон",width:.79,length:100,move:.23,drift:.54,hp:4,color:"#e3e1d8"}
  ];
  const paints=[{id:"stock",name:"Заводской",price:0,color:null},{id:"black",name:"Чёрный",price:0,color:"#252a33"},{id:"white",name:"Белый",price:0,color:"#e5e6e5"},{id:"red",name:"Burgundy",price:120,color:"#9d354a"},{id:"blue",name:"Midnight Blue",price:150,color:"#426eac"},{id:"mint",name:"Jade",price:180,color:"#32a88d"}];
  const traffic=[
    {type:"sedan",width:.68,length:76,rate:[.70,.88]},{type:"granta",width:.68,length:74,rate:[.69,.87]},
    {type:"compact",width:.59,length:64,rate:[.65,.83]},{type:"suv",width:.77,length:84,rate:[.70,.89]},
    {type:"sport",width:.71,length:81,rate:[.61,.80]},{type:"van",width:.79,length:100,rate:[.79,.93]},
    {type:"truck",width:.82,length:175,rate:[.86,.97]},{type:"bus",width:.83,length:148,rate:[.82,.94]},
    {type:"bike",width:.29,length:38,rate:[.48,.67]},{type:"bike",width:.29,length:38,rate:[.52,.72]}
  ];
  const palette=["#bcc3ce","#9a4950","#c1ad8c","#51738d","#3b424d","#dddcd5","#718e78","#9c8655"];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const laneCount=(v,max=C.maxLanes)=>clamp(Math.round(Number(v)||4),C.minLanes,max);
  const widthRatios={bike:.31,truck:.30,bus:.30,van:.36,cyber:.43,suv:.46,compact:.46,porsche:.46,sedan:.42,granta:.42,sport:.44,ferrari:.45,gtr:.45,supra:.44};
  const nominalWidth=car=>car.length*(widthRatios[car.type||car.id]||.43);
  const widthInLanes=(car,lanes)=>Math.min(car.width,nominalWidth(car)/(370/lanes));
  function rng(seed){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
  const pick=(a,r)=>a[Math.floor(r()*a.length)];
  const CHUNK=2400,STEP=30,STEPS=CHUNK/STEP,SHIFT=5,LOOK=3500,MERGE_START=1600,MERGE_END=1050;
  const relative=(c,d)=>(c.at-d)*c.rate;
  const halfBound=c=>(100+c.length)/2+12;
  function routeTable(list,start,lanes,withPaths=true){
    const mask=(1<<lanes)-1,blocked=new Uint16Array(STEPS+1),reachable=new Uint16Array(STEPS+1);
    for(const c of list){const half=(halfBound(c)+STEP*c.rate)/c.rate,a=Math.max(0,Math.ceil((c.at-half-start)/STEP)),b=Math.min(STEPS,Math.floor((c.at+half-start)/STEP));for(let i=a;i<=b;i++)blocked[i]|=1<<c.lane}
    reachable[STEPS]=mask&~blocked[STEPS];
    for(let i=STEPS-1;i>=0;i--){
      const free=mask&~blocked[i];let valid=reachable[i+1]&free;
      if(i+SHIFT<=STEPS){let occupied=0;for(let j=i;j<=i+SHIFT;j++)occupied|=blocked[j];const clear=mask&~occupied,dest=reachable[i+SHIFT]&clear;valid|=clear&((dest<<1)|(dest>>>1))}
      reachable[i]=valid;
    }
    if(reachable[0]!==mask)return null;if(!withPaths)return true;
    const paths=Array.from({length:STEPS+1},()=>Array(lanes).fill(-2));
    for(let l=0;l<lanes;l++)if(reachable[STEPS]&(1<<l))paths[STEPS][l]=l;
    for(let i=STEPS-1;i>=0;i--)for(let l=0;l<lanes;l++){
      if(!(reachable[i]&(1<<l)))continue;
      if(reachable[i+1]&(1<<l)){paths[i][l]=l;continue}
      for(const to of [l-1,l+1]){if(to<0||to>=lanes||i+SHIFT>STEPS||!(reachable[i+SHIFT]&(1<<to)))continue;let free=true;for(let j=i;j<=i+SHIFT;j++)if(blocked[j]&((1<<l)|(1<<to))){free=false;break}if(free){paths[i][l]=to;break}}
    }
    return paths;
  }
  function sameLaneClear(a,b){
    if(a.lane!==b.lane&&a.approachLane!==b.lane&&b.approachLane!==a.lane&&(a.approachLane==null||a.approachLane!==b.approachLane))return true;
    const start=Math.max(a.at-2000/a.rate,b.at-2000/b.rate),end=Math.min(a.at+360/a.rate,b.at+360/b.rate);
    if(start>=end)return true;
    const x=relative(a,start)-relative(b,start),y=relative(a,end)-relative(b,end),gap=(a.length+b.length)/2+22;
    return x*y>0&&Math.min(Math.abs(x),Math.abs(y))>gap;
  }
  function makeChunk(m){
    const start=m.nextAt,r=m.random,lanes=m.lanes,p=m.profile,list=[];
    const count=Math.ceil(lanes*p.count*(1+Math.min(.15,start/240000)));

    for(let j=0;j<count*8&&list.length<count;j++){
      const type=pick(traffic,r),laneRoll=r(),heavy=["truck","bus","van"].includes(type.type),lane=Math.min(lanes-1,Math.floor((heavy?Math.sqrt(laneRoll):laneRoll)*lanes)),rate=type.rate[0]+r()*(type.rate[1]-type.rate[0]),at=start+300+r()*(CHUNK-600);
      const offset=type.type==="bike"?(r()<.5?-1:1)*.31:0;
      const c={type:type.type,width:type.width,length:type.length,rate,at,lane,offset,visualLane:lane+offset,yieldLane:null,color:pick(palette,r),weave:type.type==="bike"?0:r()*.026,phase:r()*Math.PI*2,near:Infinity,hit:false,shielded:false,done:false};
      if(!list.every(b=>sameLaneClear(c,b))||!m.vehicles.every(b=>sameLaneClear(c,b)))continue;
      list.push(c);if(!routeTable(list,start,lanes,false))list.pop();
    }
    // Reserve both lanes for optional distant merges; the certified encounter lane never changes.
    for(const c of list){
      if(c.type==="bike"||c.type==="truck"||c.type==="bus"||c.type==="van"||c.phase>=Math.PI*.72)continue;
      const from=c.lane+(c.phase<Math.PI*.36?-1:1);
      if(from<0||from>=lanes)continue;
      c.approachLane=from;
      if(!list.every(b=>b===c||sameLaneClear(c,b))||!m.vehicles.every(b=>sameLaneClear(c,b)))delete c.approachLane;
    }
    list.sort((a,b)=>a.at-b.at);for(const c of list){c.id=m.vehicleId++;trafficPose(c,m.distance,m.time);m.vehicles.push(c)}
    if(m.chunkId%2===1){
      const at=start+CHUNK*.5,lane=Math.floor(r()*lanes);
      if(!list.some(c=>c.lane===lane&&Math.abs(relative(c,at))<halfBound(c)+40))m.pickupsList.push({at,lane,type:m.chunkId%4===1?"nitro":"shield",taken:false});
    }
    const chunk={start,list,paths:routeTable(list,start,lanes),id:m.chunkId++};m.chunks.push(chunk);m.nextAt+=CHUNK;return chunk;
  }
  function trafficPose(c,distance,time){
    const base=c.lane+c.offset,from=c.approachLane;
    const t=from==null?1:clamp((MERGE_START-relative(c,distance))/(MERGE_START-MERGE_END),0,1);
    const blend=t*t*(3-2*t);
    c.visualLane=(from==null?base:from+c.offset+(c.lane-from)*blend)+(c.weave?Math.sin(time*.85+c.phase)*c.weave:0);
    c.yaw=from==null?0:(c.lane-from)*.23*Math.sin(Math.PI*t)**2;
  }
  function createRun(options={}){
    const car=cars.find(c=>c.id===options.car)||cars[1],lanes=laneCount(options.lanes),x=Math.floor((lanes-1)/2);
    const difficulty=Object.hasOwn(profiles,options.difficulty)?options.difficulty:"normal",profile=profiles[difficulty];
    const m={car,lanes,difficulty,profile,x,target:x,move:null,angle:0,driftArm:0,driftUntil:0,driftId:0,driftAwarded:0,queued:0,seed:options.seed>>>0,random:rng(options.seed>>>0),mode:options.mode==="sprint"?"sprint":"endless",time:0,distance:0,speed:profile.speed,score:0,combo:1,comboCount:0,comboTime:0,maxCombo:1,maxHp:difficulty==="hard"?3:car.hp,hp:difficulty==="hard"?3:car.hp,nitroCharge:100,nitro:0,shield:0,shieldCharges:clamp(1+(options.extraShield?1:0),1,3),inv:0,vehicles:[],chunks:[],pickupsList:[],nextAt:0,chunkId:0,vehicleId:0,passes:0,close:0,drifts:0,hits:0,pickups:0,events:[],ended:false,won:false,paid:false,cleanAt:0,section:0};
    while(m.nextAt<=LOOK)makeChunk(m);return m;
  }
  function emit(m,type,text){if(m.events.length<50)m.events.push({type,text})}
  function armDrift(m){if(m.ended)return false;m.driftArm=m.driftArm>0?0:1.6;emit(m,"info",m.driftArm?"ДРИФТ ГОТОВ":"ДРИФТ ВЫКЛ");return !!m.driftArm}
  function change(m,dir){
    if(m.ended||![-1,1].includes(dir))return false;
    if(m.move){m.queued=dir;return false}
    const to=clamp(m.target+dir,0,m.lanes-1);if(to===m.target)return false;
    const drift=m.driftArm>0;m.driftArm=0;
    m.move={from:m.x,to,elapsed:0,duration:drift?m.car.drift:m.car.move,dir,drift};
    m.target=to;
    if(drift){m.driftId++;m.driftUntil=m.time+.95;emit(m,"drift","DRIFT")}
    return true;
  }
  function nitro(m){if(m.ended||m.nitro>0||m.nitroCharge<100)return false;m.nitroCharge=0;m.nitro=3.8;emit(m,"nitro","NITRO");return true}
  function shield(m){if(m.ended||m.shield>0||!m.shieldCharges)return false;m.shieldCharges--;m.shield=6;emit(m,"shield","ЗЕЛЁНЫЙ КОРИДОР");return true}
  function score(m,value,type,combo=false){if(combo){m.comboCount++;m.combo=clamp(1+Math.floor(m.comboCount/2),1,5);m.maxCombo=Math.max(m.maxCombo,m.combo);m.comboTime=3.2}
    const n=value*m.combo;m.score+=n;emit(m,type,"+"+n);return n}
  function hit(m,c){if(c.hit)return;c.hit=true;if(m.inv>0||m.shield>0)return;m.hp--;m.hits++;m.inv=1.15;m.combo=1;m.comboCount=0;m.comboTime=0;m.cleanAt=m.distance;emit(m,"hit","−1 HP");if(m.hp<=0)m.ended=true}
  function retain(list,keep){let n=0;for(let i=0;i<list.length;i++)if(keep(list[i]))list[n++]=list[i];list.length=n}
  function tick(m,dt){
    if(m.ended||!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(dt,.033);m.time+=dt;
    const hadShield=m.shield>0;
    for(const k of ["nitro","shield","inv","driftArm","comboTime"])m[k]=Math.max(0,m[k]-dt);
    if(hadShield&&!m.shield){m.inv=Math.max(m.inv,.8);emit(m,"info","ЩИТ ИСЧЕРПАН")}
    if(!m.comboTime){m.combo=1;m.comboCount=0}
    const goal=Math.min(m.profile.max,m.profile.speed+m.time*m.profile.accel)+(m.nitro>0?90:0);
    m.speed+=(goal-m.speed)*Math.min(1,dt*4);m.distance+=m.speed*dt;
    if(m.move){
      const a=m.move;a.elapsed+=dt;const t=clamp(a.elapsed/a.duration,0,1),e=t*t*(3-2*t);
      m.x=a.from+(a.to-a.from)*e;
      m.angle=a.dir*(a.drift?(t<.47?.72*Math.sin(Math.PI*t/.47)**2:-.49*Math.sin(Math.PI*(t-.47)/.53)**2):.19*Math.sin(Math.PI*t)**2);
      if(t>=1){m.x=a.to;m.angle=0;m.move=null;if(m.queued){const q=m.queued;m.queued=0;change(m,q)}}
    }
    while(m.nextAt<=m.distance+LOOK)makeChunk(m);
    for(const c of m.vehicles){
      const dz=relative(c,m.distance);if(c.done)continue;const half=(m.car.length+c.length)/2;
      if(c.yieldLane===null)trafficPose(c,m.distance,m.time);
      if(m.shield>0&&dz<920&&dz>-half-45){
        const open=Math.round(m.target),base=c.lane+c.offset;
        if((Math.abs(base-open)<.62||Math.abs(c.visualLane-m.x)<.65)&&(c.yieldLane===null||Math.abs(c.yieldLane-open)<.7)){
          const choices=[-.55,...Array.from({length:m.lanes},(_,i)=>i),m.lanes-.45].filter(i=>i!==open&&Math.abs(i-base)<=1.4).sort((a,b)=>Math.abs(a-base)-Math.abs(b-base));
          const free=choices.find(l=>!m.vehicles.some(b=>b!==c&&!b.done&&Math.abs(relative(b,m.distance)-dz)<(b.length+c.length)/2+22&&(Math.abs((b.yieldLane??b.visualLane)-l)<.8||Math.abs(b.visualLane-l)<.8)));
          if(free!==undefined){c.yieldLane=free;c.shielded=true}
        }
      }
      if(c.yieldLane!==null&&m.shield<=0&&dz>half+180&&Math.abs(m.x-(c.lane+c.offset))>.85){
        const base=c.lane+c.offset,clear=!m.vehicles.some(b=>b!==c&&!b.done&&Math.abs(relative(b,m.distance)-dz)<(b.length+c.length)/2+35&&(Math.abs(b.visualLane-base)<.8||Math.abs((b.yieldLane??b.visualLane)-base)<.8));
        if(clear)c.yieldLane=base;
      }
      if(c.yieldLane!==null){const diff=c.yieldLane-c.visualLane;c.visualLane+=Math.sign(diff)*Math.min(Math.abs(diff),dt*4.8);if(m.shield<=0&&Math.abs(c.visualLane-(c.lane+c.offset))<.001&&c.yieldLane===c.lane+c.offset)c.yieldLane=null}

      const gap=Math.abs(m.x-c.visualLane)-(widthInLanes(m.car,m.lanes)+widthInLanes(c,m.lanes))/2;
      if(Math.abs(dz)<half+12){
        if(m.shield>0)c.shielded=true;
        else if(gap<0&&Math.abs(dz)<half-3){hit(m,c);if(m.ended)return}
        else if(gap>=0)c.near=Math.min(c.near,gap);
      }
      if(dz<-(half+13)){
        c.done=true;
        if(!c.hit&&!c.shielded&&!m.ended){
          if(c.near<.72){m.passes++;m.nitroCharge=Math.min(100,m.nitroCharge+(m.nitro>0?0:6));score(m,25,"pass")}
          if(c.near<.20){m.close++;score(m,c.type==="bike"?100:75,"close",true)}
          if(m.driftId!==m.driftAwarded&&m.time<=m.driftUntil&&c.near<.35){m.driftAwarded=m.driftId;m.drifts++;score(m,75,"drift",true)}
        }
      }
    }
    for(const p of m.pickupsList){if(!p.taken&&Math.abs(p.at-m.distance)<28&&Math.abs(m.x-p.lane)<.38){p.taken=true;m.pickups++;if(p.type==="shield"){m.shieldCharges=Math.min(3,m.shieldCharges+1);emit(m,"shield","+1 ЩИТ")}else{m.nitroCharge=Math.min(100,m.nitroCharge+45);emit(m,"nitro","+45% NITRO")}}}
    retain(m.vehicles,c=>relative(c,m.distance)>-360);retain(m.chunks,c=>c.start+CHUNK>=m.distance-80);retain(m.pickupsList,p=>p.at>m.distance-100);
    if(m.shield>0)m.cleanAt=m.distance;
    if(m.distance-m.cleanAt>=2200&&!m.ended&&m.shield<=0){m.cleanAt=m.distance;m.section++;score(m,100,"clean",false)}
    if(m.mode==="sprint"&&m.time>=60&&!m.ended){m.won=true;score(m,500,"finish");m.ended=true}
  }
  function settle(m){if(m.paid)return 0;m.paid=true;return Math.floor(m.score/100)+(m.won?50:0)}
  function tests(){
    const check=(v,s)=>{if(!v)throw Error(s)};let chunks=0,vehicles=0,runs=0,merges=0;const totals={easy:0,normal:0,hard:0},types=new Set();
    for(const difficulty of ["easy","normal","hard"])for(let l=3;l<=12;l++)for(let seed=0;seed<8;seed++){
      const m=createRun({lanes:l,seed,difficulty}),n=createRun({lanes:l,seed,difficulty});
      for(let j=0;j<8;j++){if(j>=m.chunks.length){makeChunk(m);makeChunk(n)}const a=m.chunks[j],b=n.chunks[j];check(JSON.stringify(a.list)===JSON.stringify(b.list),"determinism");check(a.paths[0].every(v=>v!==-2),"reachable");check(a.list.every(c=>c.at>a.start&&c.at<a.start+CHUNK&&c.rate>0&&c.rate<1),"bounds");
        for(let i=0;i<a.list.length;i++){const c=a.list[i];types.add(c.type);vehicles++;if(c.approachLane!=null){merges++;check(Math.abs(c.approachLane-c.lane)===1,"adjacent merge");const far={...c},near={...c};trafficPose(far,c.at-(MERGE_START+10)/c.rate,0);trafficPose(near,c.at-(MERGE_END-10)/c.rate,0);check(Math.abs(far.visualLane-(c.approachLane+c.offset))<.027&&Math.abs(near.visualLane-(c.lane+c.offset))<.027&&far.yaw===0&&Math.abs(near.yaw)<1e-10,"merge endpoints")}check(c.offset>=-.31&&c.offset<=.31&&c.weave<=.026,"lane offset bounds");for(let k=i+1;k<a.list.length;k++)check(sameLaneClear(c,a.list[k]),"same lane gap");if(j>0)for(const previous of m.chunks[j-1].list)check(sameLaneClear(c,previous),"cross-chunk gap")}totals[difficulty]+=a.list.length;chunks++;
      }
    }
    check(totals.hard>totals.normal&&totals.normal>totals.easy,"difficulty density "+JSON.stringify(totals));check(types.has("bike")&&types.has("truck")&&types.has("bus"),"traffic variety");check(merges>0,"traffic merge variety");
    for(const difficulty of ["easy","normal","hard"])for(let l=3;l<=12;l++)for(let seed=1;seed<=5;seed++){
      const m=createRun({lanes:l,seed,car:"van",difficulty});let lastChunk=-1,index=0,lane=m.target;
      for(let t=0;t<60*60;t++){
        const chunk=m.chunks.find(c=>m.distance>=c.start&&m.distance<c.start+CHUNK);
        if(chunk&&lastChunk!==chunk.id){lastChunk=chunk.id;index=0;lane=m.target}
        if(chunk&&!m.move&&index<STEPS&&m.distance>=chunk.start+index*STEP){const to=chunk.paths[index][lane];check(to>=0,"route action");if(to===lane)index++;else{change(m,Math.sign(to-lane));lane=to;index+=SHIFT}}
        if(t%600===0)nitro(m);tick(m,1/60);m.events.length=0;check(!m.ended&&m.hp===m.maxHp,"safe route "+difficulty+"/"+l+"/"+seed+"/"+t);
      }runs++;
    }
    for(const car of cars){const hard=createRun({car:car.id,difficulty:"hard",seed:1});check(hard.hp===3&&hard.maxHp===3,"hard hp "+car.id);const normal=createRun({car:car.id,difficulty:"normal",seed:1});check(normal.hp===car.hp&&normal.maxHp===car.hp,"normal hp "+car.id)}
    const a=createRun({lanes:3,seed:7});a.vehicles=[];a.nextAt=999999;check(nitro(a)&&!nitro(a),"nitro");check(shield(a)&&!shield(a),"shield");armDrift(a);check(change(a,1)&&a.move.drift,"drift");
    let pos=false,neg=false;for(let i=0;i<40;i++){tick(a,1/60);pos||=a.angle>.2;neg||=a.angle<-.2}check(pos&&neg&&a.x===2&&!a.move,"countersteer");check(!change(a,1),"edge");a.score=12500;check(settle(a)===125&&settle(a)===0,"settlement");
    const b=createRun({seed:1});const obstacle={at:0,rate:.8,lane:b.x,offset:0,visualLane:b.x,yieldLane:null,width:.7,length:76,type:"sedan",near:Infinity,hit:false,shielded:false,done:false};b.vehicles=[obstacle];b.nextAt=999999;tick(b,1/60);check(b.hp===b.car.hp-1,"collision");tick(b,1/60);check(b.hp===b.car.hp-1,"cooldown");
    const q=createRun({lanes:4,seed:3,difficulty:"hard"});q.vehicles=[{...obstacle,at:400,lane:q.x,visualLane:q.x,hit:false}];q.nextAt=999999;shield(q);for(let i=0;i<30;i++)tick(q,1/60);check(Math.abs(q.vehicles[0].visualLane-q.x)>.5,"shield corridor");check(q.hp===q.maxHp,"shield invulnerability");
    const bike=createRun({lanes:4,seed:2,car:"sedan"});bike.vehicles=[{...obstacle,at:0,lane:bike.x,offset:.31,visualLane:bike.x+.31,width:.29,length:38,type:"bike",hit:false}];bike.nextAt=999999;for(let i=0;i<60;i++)tick(bike,1/60);check(bike.hp===bike.car.hp&&bike.close===1,"bike clearance and score");
    const crowded=createRun({lanes:3,seed:3});crowded.vehicles=[{...obstacle,at:400,lane:1,visualLane:1,hit:false},{...obstacle,at:400,lane:0,visualLane:0,hit:false},{...obstacle,at:400,lane:2,visualLane:2,hit:false}];crowded.nextAt=999999;shield(crowded);for(let i=0;i<45;i++){const old=crowded.vehicles[0].visualLane;tick(crowded,1/60);check(Math.abs(crowded.vehicles[0].visualLane-old)<=4.8/60+.001,"shield no teleport")}check(crowded.hp===crowded.maxHp,"crowded shield safety");
    const boost=createRun({difficulty:"hard",seed:31});boost.vehicles=[];boost.nextAt=999999;boost.time=300;boost.speed=boost.profile.max;check(nitro(boost),"late nitro activation");for(let i=0;i<60;i++)tick(boost,1/60);check(boost.speed>boost.profile.max+70,"late nitro speed");for(let i=0;i<300;i++)tick(boost,1/60);check(boost.speed<boost.profile.max+1,"nitro cooldown speed");
    const shieldClean=createRun({seed:4});shieldClean.vehicles=[];shieldClean.nextAt=999999;shieldClean.distance=2199;shield(shieldClean);tick(shieldClean,1/60);check(shieldClean.section===0&&shieldClean.cleanAt===shieldClean.distance,"shield clean reset");
    const s=createRun({mode:"sprint",seed:2});s.vehicles=[];s.nextAt=999999;s.time=59.99;tick(s,.02);check(s.won&&s.ended,"sprint");
    return {chunks,vehicles,merges,simulatedRuns:runs,density:totals,trafficTypes:types.size,mechanics:"OK"};
  }
  return {C,cars,paints,profiles,nominalWidth,widthInLanes,clamp,laneCount,rng,createRun,makeChunk,relative,change,armDrift,nitro,shield,tick,settle,tests};
})();
