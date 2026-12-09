(function browserApp(E,Progress){
  "use strict";
  const $=id=>document.getElementById(id),{C,clamp}=E;
  const canvas=$("road");let ctx=canvas.getContext("2d",{alpha:false});const stage=$("stage"),menu=$("menu"),pause=$("pause"),result=$("result");
  const progress=Progress.open(()=>window.localStorage,()=>navigator.locks),store=progress.store,{safeInt}=Progress;
  let saveProblem=progress.problem,updateReady=false;
  const touch=matchMedia("(pointer: coarse)"),noHover=matchMedia("(hover: none)"),fine=matchMedia("(pointer: fine)");
  const mobileDevice=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1)||(touch.matches&&!fine.matches)||(navigator.maxTouchPoints>0&&(noHover.matches||matchMedia("(max-width: 600px)").matches));
  const migrateControls=()=>["auto","keyboard","swipe","buttons"].includes(store.controlMode)?store.controlMode:store.controls==="swipe"?"swipe":store.controls==="buttons"?(mobileDevice?"buttons":"keyboard"):"auto";
  let data={coins:safeInt(store.coins),owned:E.paints.filter(p=>!p.price||Array.isArray(store.owned)&&store.owned.includes(p.id)).map(p=>p.id),pack:Math.min(99,safeInt(store.pack)),records:Progress.records(store.records),car:E.cars.some(c=>c.id===store.car)?store.car:"sedan",paint:"stock",lanes:E.laneCount(store.lanes,E.C.maxLanes),theme:["auto","night","day","coast","snow"].includes(store.theme)?store.theme:"auto",mode:store.mode==="sprint"?"sprint":"endless",difficulty:["easy","normal","hard"].includes(store.difficulty)?store.difficulty:"normal",controlMode:migrateControls(),sound:store.sound!==false,reduce:store.reduce===true||(!("reduce"in store)&&matchMedia("(prefers-reduced-motion: reduce)").matches)};
  if(data.owned.includes(store.paint))data.paint=store.paint;
  const translations={
  "Не удаётся сохранить прогресс. Изменения останутся только в этой сессии.":"Progress cannot be saved. Changes are temporary.",
  "Сохранённые данные повреждены. Загружены настройки по умолчанию.":"Saved progress is damaged. Defaults loaded.",
  "Прогресс изменён в другой вкладке. Перезагрузите игру перед сохранением.":"Progress changed in another tab. Reload before saving.",
  "В заезд":"Equip",
  "Обновление готово. Закройте все вкладки игры и откройте её снова.":"Update ready. Close all game tabs and reopen.",
  "Игра установлена":"Game installed",
  "Не удалось открыть установку":"Could not open installation",
  "Самопроверка пройдена":"Self-test passed",
  "Ошибка самопроверки":"Self-test failed",

  "Обгоняй. Меняй полосы. Держи комбо.":"Overtake. Switch lanes. Keep your combo.",
  "В запасе":"In reserve",
  "Купить":"Buy",
  "Использовать дополнительный щит":"Use extra shield",
  "Экранные стрелки":"On-screen arrows",

  "Гараж":"Garage",

  "Авто":"Auto",
  "Клавиши":"Keys",
  "Статистика заезда":"Run statistics",

  "Игровая статистика":"Race statistics",
  "Здоровье":"Health",
  "Время":"Time",
  "Ожидание":"Standby",

  "SHASHKI — мобильная аркада, бесконечная виртуальная трасса.": "SHASHKI — mobile arcade driving on an endless virtual road.",
  "Игровая дорога. Свайпы или касание слева и справа для смены полосы.": "Game road. Swipe or tap left and right to change lanes.",
  "Очки": "Score",
  "Пауза": "Pause",
  "Влево": "Left",
  "Вправо": "Right",
  "ЩИТ": "SHIELD",
  "Монеты": "Coins",
  "Рекорд": "Best score",
  "Автомобиль в гараже": "Car in the garage",
  "Предыдущий автомобиль": "Previous car",
  "Следующий автомобиль": "Next car",
  "Режим": "Mode",
  "Бесконечный": "Endless",
  "Спринт · 60 сек": "Sprint · 60 sec",
  "Полосы": "Lanes",
  "Автомобиль": "Car",
  "Цвет": "Paint",
  "Плотность потока": "Traffic density",
  "Лёгкий": "Easy",
  "Средний": "Normal",
  "Сложный": "Hard",
  "Окружение": "Environment",
  "Автосмена": "Automatic",
  "Ночь": "Night",
  "День": "Day",
  "Побережье": "Coast",
  "Зима": "Winter",
  "Доп. щит": "Extra shield",
  "100 монет": "100 coins",
  "Управление": "Controls",
  "Свайпы": "Swipes",
  "Кнопки": "Buttons",
  "Звук": "Sound",
  "Мягкие эффекты": "Reduced effects",
  "ИГРАТЬ": "PLAY",
  "Установить игру": "Install game",
  "Свайп / тап": "Swipe / tap",
  "Drift + свайп": "Drift + swipe",
  "Нитро": "Nitro",
  "Щит": "Shield",
  "Полоса": "Lane",
  "Дрифт": "Drift",
  "Щит / пауза": "Shield / pause",
  "ПРОДОЛЖИТЬ": "RESUME",
  "Завершить и получить монеты": "End run and collect coins",
  "В гараж без награды": "Garage without reward",
  "Результат": "Result",
  "Обгоны": "Overtakes",
  "Макс. комбо": "Max combo",
  "Дистанция": "Distance",
  "Столкновения": "Collisions",
  "ЕЩЁ ЗАЕЗД": "RACE AGAIN",
  "В гараж": "Garage",
  "НОЧНОЙ ГОРОД": "NIGHT CITY",
  "ДНЕВНАЯ ТРАССА": "DAY HIGHWAY",
  "ПОБЕРЕЖЬЕ": "COAST",
  "ЗИМНЯЯ ДОРОГА": "WINTER ROAD",
  "Финиш!": "Finish!",
  "Заезд завершён": "Run over",
  "Результат заезда": "Run result",
  "Не хватает монет": "Not enough coins",
  "Цвет куплен!": "Paint purchased!",
  "Дополнительный щит куплен": "Extra shield purchased",
  "ГОТОВ": "READY",
  "ЛЁГКИЙ": "EASY",
  "СРЕДНИЙ": "NORMAL",
  "СЛОЖНЫЙ": "HARD",
  "Стрелки": "Arrows",
  "Drift + стрелка": "Drift + arrow",
  "Safari: Поделиться → На экран «Домой»": "Safari: Share → Add to Home Screen",
  "Заводской": "Factory",
  "Чёрный": "Black",
  "Белый": "White",
  "Газель · 3302": "GAZelle · 3302",
  "ЗЕЛЁНЫЙ КОРИДОР": "GREEN CORRIDOR",
  "ЩИТ ИСЧЕРПАН": "SHIELD EXPIRED",
  "+1 ЩИТ": "+1 SHIELD",
  "Язык": "Language",
  "Близкие обгоны": "Close calls",
  "м": "m",
  "с": "s",
  "полоса": "lane",
  "полосы": "lanes",
  "полос": "lanes",
  "монета": "coin",
  "монеты": "coins",
  "монет": "coins",
  "ДРИФТ ГОТОВ": "DRIFT READY",
  "ДРИФТ ВЫКЛ": "DRIFT OFF",
  "БЛИЗКО ": "CLOSE ",
  "ЧИСТО ": "CLEAN ",
  "разрешение": "resolution"
};
  const detectedLanguage=()=>{for(const locale of navigator.languages?.length?navigator.languages:[navigator.language]){const code=String(locale||"").toLowerCase().split("-")[0];if(code==="ru"||code==="en")return code}return "en"};
  data.language=["ru","en"].includes(store.language)?store.language:null;
  let lang=data.language||detectedLanguage(),noticeKey=null,noticeTimer=null;
  const t=key=>lang==="en"&&Object.hasOwn(translations,key)?translations[key]:key;
  const number=value=>value.toLocaleString(lang==="ru"?"ru-RU":"en-US");
  const count=(value,one,few,many)=>number(value)+" "+t(lang==="en"?(value===1?one:many):value%100>=11&&value%100<=14?many:value%10===1?one:value%10>=2&&value%10<=4?few:many);
  const coins=value=>count(value,"монета","монеты","монет");
  const distance=value=>number(value)+" "+t("м");
  const seconds=value=>value+" "+t("с");
  const carName=car=>t(car.name);
  const saveMessages={unavailable:"Не удаётся сохранить прогресс. Изменения останутся только в этой сессии.",corrupt:"Сохранённые данные повреждены. Загружены настройки по умолчанию.",conflict:"Прогресс изменён в другой вкладке. Перезагрузите игру перед сохранением."};
  const noticeTypes={
    [saveMessages.unavailable]:"error",
    [saveMessages.corrupt]:"warning",
    [saveMessages.conflict]:"warning",
    "Не хватает монет":"warning",
    "Цвет куплен!":"success",
    "Дополнительный щит куплен":"success",
    "Игра установлена":"success",
    "Не удалось открыть установку":"error",
    "Самопроверка пройдена":"success",
    "Ошибка самопроверки":"error"
  };
  function renderNotice(){
    if(!noticeKey)return;
    const message=t(noticeKey);
    $("toastMessage").textContent=message;
    $("notice").textContent=state==="menu"?message:"";
    $("pauseNotice").textContent=state==="paused"?message:"";
    $("resultNotice").textContent=state==="result"?message:"";
  }
  function dismissNotice(){
    clearTimeout(noticeTimer);noticeTimer=null;noticeKey=null;
    $("garageToast").classList.remove("visible");
    for(const id of ["notice","pauseNotice","resultNotice"])$(id).textContent="";
  }
  function notify(key){
    clearTimeout(noticeTimer);noticeKey=key;
    const toast=$("garageToast"),kind=noticeTypes[key]||"info";
    toast.dataset.kind=kind;
    for(const icon of toast.querySelectorAll("[data-toast-icon]"))icon.hidden=icon.dataset.toastIcon!==kind;
    renderNotice();toast.classList.toggle("no-motion",data.reduce);toast.classList.add("visible");
    noticeTimer=setTimeout(dismissNotice,kind==="info"||Object.values(saveMessages).includes(key)?6500:3800);
  }
  function applyLanguage(){
    document.documentElement.lang=lang;
    document.querySelector('meta[name="description"]').content=t("SHASHKI — мобильная аркада, бесконечная виртуальная трасса.");
    for(const node of document.querySelectorAll("[data-i18n]"))node.textContent=t(node.dataset.i18n);
    for(const node of document.querySelectorAll("[data-i18n-aria]"))node.setAttribute("aria-label",t(node.dataset.i18nAria));
    const toggle=$("languageToggle"),target=lang==="ru"?"en":"ru",label=target==="ru"?"Русский":"English";
    toggle.dataset.target=target;toggle.setAttribute("aria-label",label);toggle.title=label;
    for(const flag of toggle.querySelectorAll("[data-flag]"))flag.toggleAttribute("hidden",flag.dataset.flag!==target);
    for(const item of menus){const label=item.select.getAttribute("aria-label");item.trigger.setAttribute("aria-label",label);item.popup.setAttribute("aria-label",label)}
    renderNotice();
    closeMenus();refreshMenu();
  }
  $("languageToggle").onclick=()=>{lang=lang==="ru"?"en":"ru";data.language=lang;persist();applyLanguage()};
  let pendingSaves=0,saveRevision=0;
  function warnPendingSave(event){event.preventDefault();event.returnValue=""}
  async function persist(successMessage){
    const revision=++saveRevision;
    if(pendingSaves++===0)window.addEventListener("beforeunload",warnPendingSave);
    let problem;
    try{problem=await progress.save(data)}
    finally{if(--pendingSaves===0)window.removeEventListener("beforeunload",warnPendingSave)}
    if(revision!==saveRevision)return;
    const previous=saveProblem;saveProblem=problem;
    if(saveProblem&&state!=="playing")notify(saveMessages[saveProblem]);
    else if(previous&&noticeKey===saveMessages[previous])dismissNotice();
    if(!saveProblem&&successMessage&&state==="menu")notify(successMessage);
  }
  let m=null,state="menu",last=performance.now(),acc=0,renderScaleX=1,renderScaleY=1,fx=[],trails=[],flash=0,drag=null,audio=null;
  let quality=1,lastHud=0,frameCount=0,frameElapsed=0,drawCost=0,slowWindows=0,fastWindows=0,dirty=true,cameraX=0,cameraZoom=1,raf=null;
  function invalidate(){dirty=true;if(raf===null)raf=requestAnimationFrame(loop)}
  const perfMode=new URLSearchParams(location.search).has("perf");
  const perfLabel=document.createElement("span");if(perfMode){perfLabel.style.cssText="position:absolute;top:2px;right:4px;z-index:20;background:#111b;color:#fff;font:11px monospace;pointer-events:none;padding:3px";stage.append(perfLabel)}
  const palettes={
    night:{sky:"#101b2a",ground:"#17202b",road:"#282c36",line:"#c2c8ce",edge:"#e2b05f",light:"#ffc97c",grass:"#253a43"},
    day:{sky:"#9bb9c8",ground:"#5b786a",road:"#50565c",line:"#f4f4ee",edge:"#d8e6e6",light:"#f7e6b7",grass:"#577e60"},
    coast:{sky:"#739eac",ground:"#2b666b",road:"#414953",line:"#f1e8db",edge:"#ffc47d",light:"#ffd4a2",grass:"#a08c65"},
    snow:{sky:"#6d8b9b",ground:"#b9c9cc",road:"#414955",line:"#e7f0f3",edge:"#eef4fa",light:"#ddeeff",grass:"#a5b7bf"}
  };
  const names={night:"НОЧНОЙ ГОРОД",day:"ДНЕВНАЯ ТРАССА",coast:"ПОБЕРЕЖЬЕ",snow:"ЗИМНЯЯ ДОРОГА"};
  function option(s,v,label){const el=document.createElement("option");el.value=v;el.textContent=label;s.append(el)}
  function laneOptions(){const s=$("lanes");s.replaceChildren();for(let i=E.C.minLanes;i<=(E.C.maxLanes);i++)option(s,i,count(i,"полоса","полосы","полос"));data.lanes=E.laneCount(data.lanes,E.C.maxLanes);s.value=data.lanes;invalidate()}
  function carOptions(){const s=$("car");s.replaceChildren();for(const c of E.cars)option(s,c.id,carName(c));s.value=data.car}
  function paintOptions(){const s=$("paint");s.replaceChildren();for(const p of E.paints)option(s,p.id,t(p.name)+(data.owned.includes(p.id)?"":" · "+coins(p.price)));s.value=data.paint}
  function refreshMenu(){laneOptions();carOptions();paintOptions();$("car").value=data.car;$("theme").value=data.theme;$("mode").value=data.mode;$("sound").checked=data.sound;$("reduce").checked=data.reduce;refreshWallet();syncMenus();syncFlow();syncControls();preview()}
  function key(){return ["v4",data.mode,data.lanes,data.car,data.difficulty].join(":")}
  function refreshWallet(){$("wallet").textContent=number(data.coins);$("packs").textContent=data.pack;$("best").textContent=number(safeInt(data.records[key()]));$("buyPack").disabled=data.coins<100||data.pack>=99;$("usePack").disabled=data.pack===0;if(!data.pack)$("usePack").checked=false}
  function sound(type){if(!data.sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==="suspended")audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
    o.type=type==="hit"?"sawtooth":"sine";o.frequency.setValueAtTime(({hit:100,drift:260,nitro:150,shield:640,close:460,finish:760})[type]||300,now);o.frequency.exponentialRampToValueAtTime(type==="hit"?45:type==="nitro"?430:520,now+.11);g.gain.setValueAtTime(.035,now);g.gain.exponentialRampToValueAtTime(.001,now+.15);o.connect(g);g.connect(audio.destination);o.start();o.stop(now+.16)}catch{}}
  function vibrate(ms){if(!data.reduce&&navigator.vibrate)navigator.vibrate(ms)}
  function setState(next){const previous=state;state=next;dismissNotice();menu.hidden=next!=="menu";pause.hidden=next!=="paused";result.hidden=next!=="result";$("hud").hidden=next==="menu"||next==="result";$("controls").hidden=next!=="playing";$("pauseBtn").disabled=next!=="playing";if(next!=="playing"&&saveProblem)notify(saveMessages[saveProblem]);else if(next==="menu"&&updateReady)notify("Обновление готово. Закройте все вкладки игры и откройте её снова.");if(next==="paused"&&m){hud();setText($("pauseScore"),number(m.score));setText($("pauseDistance"),distance(Math.floor(m.distance/10)));$("resume").focus({preventScroll:true})}else if(next==="result")$("retry").focus({preventScroll:true});else if(next==="playing")canvas.focus({preventScroll:true});else if(next==="menu"&&previous!=="menu")$("start").focus({preventScroll:true});acc=0;drag=null;last=performance.now();lastHud=0;frameCount=frameElapsed=drawCost=slowWindows=fastWindows=0;invalidate()}
  function newRun(){closeMenus();let extra=$("usePack").checked&&data.pack>0;if(extra){data.pack--;if(!data.pack){$("usePack").checked=false;$("usePack").disabled=true}persist()}const seed=(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0;m=E.createRun({lanes:data.lanes,car:data.car,mode:data.mode,difficulty:data.difficulty,seed,extraShield:extra});fx=[];trails=[];flash=0;cameraX=0;cameraZoom=1;setState("playing");sound("nitro");hud()}
  function finish(){if(!m||state==="result")return;const gained=E.settle(m);data.coins=Math.min(1e9,data.coins+gained);data.records[key()]=Math.max(safeInt(data.records[key()]),m.score);persist();$("resultTitle").textContent=t(m.won?"Финиш!":m.hp<=0?"Заезд завершён":"Результат заезда");$("finalScore").textContent=number(m.score);$("finalCoins").textContent="+"+coins(gained);$("statPass").textContent=number(m.passes);$("statClose").textContent=number(m.close);$("statDrift").textContent=number(m.drifts);$("statCombo").textContent="×"+m.maxCombo;$("statDistance").textContent=distance(Math.floor(m.distance/10));$("statHits").textContent=number(m.hits);setState("result");hud()}
  function home(){closeMenus();m=null;fx=[];trails=[];cameraX=0;cameraZoom=1;setState("menu");refreshMenu()}
  function togglePause(){if(state==="playing")setState("paused");else if(state==="paused")setState("playing")}
  $("start").onclick=newRun;$("retry").onclick=newRun;$("home").onclick=home;$("pauseBtn").onclick=togglePause;$("resume").onclick=togglePause;$("bank").onclick=finish;$("quit").onclick=home;
  $("lanes").onchange=e=>{data.lanes=E.laneCount(e.target.value,E.C.maxLanes);invalidate();persist();refreshWallet()};
  $("car").onchange=e=>{data.car=e.target.value;persist();refreshWallet();preview()};
  $("mode").onchange=e=>{data.mode=e.target.value;persist();refreshWallet()};
  $("theme").onchange=e=>{data.theme=e.target.value;invalidate();persist()};
  $("sound").onchange=e=>{data.sound=e.target.checked;persist()};$("reduce").onchange=e=>{data.reduce=e.target.checked;persist()};
  $("paint").onchange=e=>{const p=E.paints.find(p=>p.id===e.target.value);if(!p)return;let purchased=false;if(!data.owned.includes(p.id)){if(data.coins<p.price){notify("Не хватает монет");paintOptions();syncMenus();return}data.coins-=p.price;data.owned.push(p.id);purchased=true}data.paint=p.id;persist(purchased?"Цвет куплен!":null);paintOptions();refreshWallet();syncMenus();preview()};
  $("buyPack").onclick=()=>{if(data.coins>=100&&data.pack<99){data.coins-=100;data.pack++;persist("Дополнительный щит куплен");refreshWallet()}};
  const actions={left:()=>E.change(m,-1),right:()=>E.change(m,1),drift:()=>E.armDrift(m),nitro:()=>E.nitro(m),shield:()=>E.shield(m)};
  function act(a){if(state==="playing"&&m){actions[a]();hud()}}
  for(const a of Object.keys(actions))$(a).addEventListener("click",event=>{act(a);if(event.detail>0&&state==="playing")canvas.focus({preventScroll:true})});
  document.addEventListener("keydown",e=>{if(e.key==="Tab"&&(state==="paused"||state==="result")){const buttons=[...(state==="paused"?pause:result).querySelectorAll("button:not(:disabled)")],i=buttons.indexOf(document.activeElement);if(i<0||(!e.shiftKey&&i===buttons.length-1)||(e.shiftKey&&i===0)){e.preventDefault();buttons[e.shiftKey?buttons.length-1:0].focus()}return}if(state==="menu"||state==="result")return;if(e.repeat)return;const map={ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",ShiftLeft:"drift",ShiftRight:"drift",Space:"nitro",KeyE:"shield"};if(e.code==="Escape"||e.code==="KeyP"){e.preventDefault();togglePause();return}if(map[e.code]&&state==="playing"){if(e.code==="Space"&&e.target instanceof HTMLButtonElement)return;e.preventDefault();act(map[e.code])}});
  canvas.addEventListener("pointerdown",e=>{if(state!=="playing"||effectiveControls()!=="swipe"||drag||e.isPrimary===false)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{canvas.setPointerCapture(e.pointerId)}catch{}});
  canvas.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId||drag.moved)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;if(Math.abs(x)>19&&Math.abs(x)>Math.abs(y)*1.1){drag.moved=true;act(x<0?"left":"right")}});
  canvas.addEventListener("pointerup",e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved){if(Math.abs(dx)>19&&Math.abs(dx)>Math.abs(dy))act(dx<0?"left":"right");else if(Math.hypot(dx,dy)<12){const r=canvas.getBoundingClientRect();act(e.clientX-r.left<r.width/2?"left":"right")}}drag=null});
  canvas.addEventListener("pointercancel",e=>{if(drag?.id===e.pointerId)drag=null});canvas.addEventListener("lostpointercapture",e=>{if(drag?.id===e.pointerId)drag=null});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="playing")setState("paused")});window.addEventListener("blur",()=>{if(state==="playing")setState("paused")});
  function resize(){
    const r=stage.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2.5)*quality;
    const w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    renderScaleX=w/C.W;renderScaleY=h/C.H;invalidate();
  }
  window.addEventListener("resize",resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);resize();
  function round(x,y,w,h,r,fill,stroke){r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function line(x,y,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
  // A single camera projection for road, mesh vertices, lights and particles.
  const horizon=137,focal=550;
  function projection(x,z,height=0){
    const s=focal/(focal+Math.max(-255,z)),v=s*cameraZoom;
    return{x:210+(x-210-cameraX)*v+19*(1-s),y:horizon+(C.playerY-horizon)*v-height*v*.82,s:v}
  }
  const shades=new Map();
  const shade=(hex,k)=>{const key=hex+":"+k;if(shades.has(key))return shades.get(key);const a=parseInt(hex.slice(1,7),16);if(!Number.isFinite(a))return hex;const value="#"+[a>>16&255,a>>8&255,a&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,"0")).join("");if(shades.size>=2048)shades.clear();shades.set(key,value);return value};
  function polygon(points,fill,stroke=null,width=1){if(!points.length)return;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
  function ground(points,fill,stroke=null){polygon(points.map(([x,z])=>projection(x,z)),fill,stroke)}
  function glows(x,y,r,color){if(r<.5||x+r<0||x-r>C.W||y+r<0||y-r>C.H)return;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"#00000000");ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
  const silhouettes={
    compact:{nose:.38,tail:.45,front:.19,rear:-.36,roof:.39,tall:.40},
    sedan:{nose:.39,tail:.42,front:.13,rear:-.23,roof:.36,tall:.37},
    granta:{nose:.36,tail:.45,front:.18,rear:-.26,roof:.38,tall:.39},
    sport:{nose:.46,tail:.47,front:.12,rear:-.24,roof:.38,tall:.35},
    suv:{nose:.48,tail:.48,front:.29,rear:-.43,roof:.44,tall:.53},
    cyber:{nose:.38,tail:.49,front:.08,rear:-.24,roof:.43,tall:.43},
    porsche:{nose:.37,tail:.48,front:.18,rear:-.30,roof:.34,tall:.30},
    ferrari:{nose:.42,tail:.48,front:.12,rear:-.20,roof:.30,tall:.27},
    gtr:{nose:.45,tail:.47,front:.12,rear:-.25,roof:.36,tall:.33},
    supra:{nose:.36,tail:.47,front:.08,rear:-.26,roof:.32,tall:.31},
    van:{nose:.44,tail:.48,front:.35,rear:-.43,roof:.44,tall:.53},
    truck:{nose:.47,tail:.49,front:.40,rear:-.47,roof:.47,tall:.53},
    bus:{nose:.48,tail:.49,front:.44,rear:-.46,roof:.47,tall:.57}
  };
  function meshCar(x,z,w,len,color,type,yaw=0,opt={}){
    const custom=opt.project,project=custom||projection;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const world=(a,b,y)=>[x+a*c+b*s,z+b*c-a*s,y];
    const P=(a,b,y)=>project(...world(a,b,y));
    const local=(a,b,y)=>P(a*w,b*len,y*w);
    const patch=(p,f,stroke=null)=>polygon(p.map(([a,b,y])=>local(a,b,y)),f,stroke,.65);
    const body=shade(color,.74),top=shade(color,1.32),dark=shade(color,.47),glass="#344d5c",glassDark="#162630";
    const scale=project(x,z,0).s??1;
    const shadow=project(x,z,0);if(!custom){ctx.save();ctx.translate(shadow.x,shadow.y);ctx.rotate(yaw*.68);ctx.fillStyle="#03060972";ctx.beginPath();ctx.ellipse(0,5*scale,w*.65*scale,len*.42*scale,0,0,Math.PI*2);ctx.fill();ctx.restore()}
    if(type==="bike"){
      const wheel=(b)=>{patch([[-.17,b-.12,.04],[.17,b-.12,.04],[.17,b+.12,.04],[-.17,b+.12,.04]],"#12161b");patch([[-.13,b-.11,.28],[.13,b-.11,.28],[.13,b+.11,.28],[-.13,b+.11,.28]],"#242a31")};
      wheel(.32);wheel(-.32);patch([[-.34,.27,.25],[.34,.27,.25],[.43,.02,.43],[.30,-.26,.28],[-.30,-.26,.28],[-.43,.02,.43]],color);
      patch([[-.25,.04,.45],[.25,.04,.45],[.22,-.26,.44],[-.22,-.26,.44]],"#141c25");
      const rider=local(0,.01,1.05);ctx.fillStyle="#a5b2bf";ctx.beginPath();ctx.arc(rider.x,rider.y,Math.max(1,w*.26*scale),0,Math.PI*2);ctx.fill();
      patch([[-.20,-.35,.34],[.20,-.35,.34],[.20,-.40,.23],[-.20,-.40,.23]],"#fc3c46");return;
    }
    // Rounded longitudinal cross sections: separate Priora 2 and Granta meshes.
    function roundedSedan(){
      const gr=type==="granta",fs=[];
      function add(pts,fill,stroke=null){const depth=pts.reduce((sum,[a,b,y])=>{const [wx,wz,wh]=world(a*w,b*len,y*w);return sum+(custom&&opt.depth?opt.depth(wx,wz,wh):wz-wh*.20)},0)/pts.length;fs.push({pts,fill,stroke,depth})}
      // z, half width, hood/belt height. Tapered ends and curved shoulders.
      const bodySections=gr?[[.50,.25,.16],[.475,.39,.23],[.42,.46,.29],[.29,.50,.34],[.10,.49,.35],[-.12,.49,.36],[-.31,.50,.37],[-.43,.46,.35],[-.48,.37,.28],[-.50,.25,.20]]:[[.50,.23,.14],[.48,.36,.19],[.44,.43,.25],[.33,.49,.31],[.15,.50,.34],[-.08,.49,.35],[-.28,.49,.34],[-.40,.46,.32],[-.47,.38,.26],[-.50,.24,.17]];
      const ring=([z,u,y])=>[[-u*.82,z,.09],[-u*.98,z,.15],[-u,z,y*.72],[-u*.87,z,y-.018],[-u*.55,z,y+.012],[0,z,y+.021],[u*.55,z,y+.012],[u*.87,z,y-.018],[u,z,y*.72],[u*.98,z,.15],[u*.82,z,.09]];
      for(let j=0;j<bodySections.length-1;j++){const a=ring(bodySections[j]),b=ring(bodySections[j+1]);for(let k=0;k<a.length-1;k++){const light=[.49,.62,.86,1.10,1.22,1.20,1.04,.78,.62,.48][k];add([a[k],a[k+1],b[k+1],b[k]],shade(color,light))}}
      for(const row of [bodySections[0],bodySections.at(-1)])add(ring(row),shade(color,.74));
      // Smooth arched roof, tapered pillars, slanted windshield and rear glass.
      const roof=gr?[[.235,.40,.34],[.18,.39,.53],[.105,.37,.67],[.035,.365,.71],[-.105,.37,.71],[-.18,.38,.64],[-.27,.41,.42],[-.31,.43,.365]]:[[.22,.40,.33],[.165,.39,.48],[.08,.365,.63],[.01,.35,.675],[-.095,.35,.68],[-.155,.37,.62],[-.245,.39,.40],[-.29,.42,.345]];
      const roofRing=([z,u,y])=>[[-.45,z,.34],[-u,z,y-.035],[-u*.78,z,y],[0,z,y+.012],[u*.78,z,y],[u,z,y-.035],[.45,z,.34]];
      for(let j=0;j<roof.length-1;j++){const a=roofRing(roof[j]),b=roofRing(roof[j+1]);for(let k=0;k<6;k++){const side=k===0||k===5,glassPanel=side||j<2||j>=5;const tint=side?(k===0?"#334956":"#20333f"):j<2?"#496575":j>=5?"#263b49":shade(color,k===2?1.32:1.16);add([a[k],a[k+1],b[k+1],b[k]],glassPanel?tint:shade(color,1.26),glassPanel?"#7d939a25":null)}}
      for(const side of [-1,1]){
        // Wheel and arch proportions, door seam, sill, mirrors.
        for(const z of [.29,-.29]){
          const wheel=[],rimPts=[],hub=[];for(let i=0;i<24;i++){const t=2*Math.PI*i/24;wheel.push([side*.474,z+Math.sin(t)*w*.19/len,.185+Math.cos(t)*.18]);rimPts.push([side*.486,z+Math.sin(t)*w*.124/len,.185+Math.cos(t)*.118]);hub.push([side*.49,z+Math.sin(t)*w*.042/len,.185+Math.cos(t)*.04])}
          add(wheel,"#0b1117");add(rimPts,"#9ba6ad");add(hub,"#27343d");
          for(let k=0;k<5;k++){const t=k*Math.PI*2/5,dt=.11;const spoke=(r,a)=>[side*.491,z+Math.sin(a)*w*r/len,.185+Math.cos(a)*r];add([spoke(.035,t-dt),spoke(.105,t-dt),spoke(.105,t+dt),spoke(.035,t+dt)],"#34424d")}
        }
        add([[side*.48,.18,.26],[side*.48,-.22,.27],[side*.475,-.22,.245],[side*.475,.18,.24]],shade(color,.67));
        add([[side*.456,.11,.34],[side*.38,.10,.55],[side*.38,.07,.55],[side*.456,.08,.34]],shade(color,.72));
        add([[side*.495,-.04,.16],[side*.497,-.04,.32],[side*.495,-.055,.32],[side*.493,-.055,.16]],shade(color,.58));
        for(const z of [.055,-.15])add([[side*.50,z+.022,.27],[side*.50,z-.022,.27],[side*.50,z-.022,.28],[side*.50,z+.022,.28]],"#87969b");
        add([[side*.45,.16,.34],[side*.58,.15,.37],[side*.59,.10,.37],[side*.46,.10,.34]],shade(color,1.10));
        const pulse=opt.shield?(data.reduce?.7:(Math.sin((m?.time||0)*Math.PI*3.6)>0?1:.22)):0,head=opt.shield&&pulse>.5?"#ffffff":"#dcebf1";
        // Priora's swept teardrops vs Granta's wider, angular facelift lamps.
        const lamp=gr?[[side*.14,.482,.239],[side*.36,.469,.262],[side*.455,.405,.293],[side*.39,.405,.273],[side*.19,.461,.221]]:[[side*.19,.483,.202],[side*.35,.46,.247],[side*.435,.365,.31],[side*.40,.365,.282],[side*.25,.445,.229]];
        add(lamp,head,"#647b8a");
        const rear=gr?[[side*.23,-.484,.235],[side*.39,-.469,.28],[side*.455,-.416,.34],[side*.43,-.432,.19],[side*.30,-.487,.17]]:[[side*.26,-.491,.18],[side*.38,-.468,.25],[side*.454,-.405,.32],[side*.432,-.418,.18],[side*.31,-.488,.14]];
        add(rear,"#f04959","#762b38");
        if(!custom&&quality>=.85&&scale>.55){const p=local(side*.34,-.48,.21);glows(p.x,p.y,6*scale,"#ff273848")}
      }
      // Distinct front fascia and trunk details. No badges.
      add([[-.24,.501,.13],[.24,.501,.13],[.29,.479,.19],[-.29,.479,.19]],"#151e24");
      add([[-.20,.493,.20],[.20,.493,.20],[.23,.481,.23],[-.23,.481,.23]],gr?"#202a30":"#788b94");
      if(gr){for(const side of [-1,1])add([[side*.18,.501,.11],[side*.34,.478,.13],[side*.39,.455,.23],[side*.32,.47,.23]],"#bbc6c8")}
      add([[-.15,-.502,.11],[.15,-.502,.11],[.15,-.502,.155],[-.15,-.502,.155]],"#c2cccf");
      fs.sort((a,b)=>b.depth-a.depth);for(const f of fs)patch(f.pts,f.fill,f.stroke);
      if(custom){
        const side=opt.nearSide||1;
        for(const z of [.29,-.29]){const p=local(side*.494,z,.185),radius=w*.175*scale;ctx.fillStyle="#10171c";ctx.beginPath();ctx.ellipse(p.x,p.y,radius*.80,radius,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#a6b0b4";ctx.beginPath();ctx.ellipse(p.x,p.y,radius*.51,radius*.65,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#39464e";ctx.lineWidth=Math.max(.6,scale*.45);for(let i=0;i<5;i++){const t=i*2*Math.PI/5;line(p.x,p.y,p.x+Math.cos(t)*radius*.48,p.y+Math.sin(t)*radius*.60,"#39464e",Math.max(.7,scale*.5))}ctx.fillStyle="#263139";ctx.beginPath();ctx.arc(p.x,p.y,radius*.18,0,2*Math.PI);ctx.fill()}
      }
      if(opt.shield){const pulse=data.reduce?.7:(Math.sin((m?.time||0)*Math.PI*3.6)>0?1:.22),height=gr?.77:.74,p=local(0,-.045,height);glows(p.x,p.y,19*scale,pulse>.5?"#299bffad":"#2168ff35");patch([[-.15,.01,height],[.15,.01,height],[.15,-.09,height],[-.15,-.09,height]],"#4299ff");patch([[-.09,.005,height+.02],[.09,.005,height+.02],[.09,-.07,height+.02],[-.09,-.07,height+.02]],pulse>.5?"#d4f5ff":"#3676cc")}
    }
    if(!custom&&!opt.player&&scale<(quality<.85?.67:.43)){
      const a=silhouettes[type]||silhouettes.sedan,large=["van","truck","bus"].includes(type),belt=large?.37:type==="suv"?.32:.25,roof=large?.83:a.tall+.18;
      const shape=[[-a.nose,.5],[a.nose,.5],[.5,.30],[.5,-.32],[a.tail,-.5],[-a.tail,-.5],[-.5,-.32],[-.5,.30]];
      for(let i=0;i<shape.length;i++){const p=shape[i],q=shape[(i+1)%shape.length];patch([[...p,.07],[...q,.07],[...q,belt],[...p,belt]],i%2?body:dark)}
      patch(shape.map(([u,v])=>[u,v,belt]),color);
      patch([[-.44,a.front,belt],[.44,a.front,belt],[a.roof,a.front-.09,roof],[-a.roof,a.front-.09,roof]],glass);
      patch([[-.44,a.rear,belt],[.44,a.rear,belt],[a.roof,a.rear+.06,roof],[-a.roof,a.rear+.06,roof]],glassDark);
      patch([[-a.roof,a.front-.09,roof],[a.roof,a.front-.09,roof],[a.roof,a.rear+.06,roof],[-a.roof,a.rear+.06,roof]],top);
      for(const side of [-1,1])patch([[side*.23,-.502,.11],[side*.43,-.502,.11],[side*.43,-.502,belt-.02],[side*.23,-.502,belt-.02]],"#ff5361");
      return;
    }
    if(type==="sedan"||type==="granta"){roundedSedan();return}
    const a=silhouettes[type]||silhouettes.sedan;
    const cargo=["van","truck","bus"].includes(type),box=type==="suv",cyber=type==="cyber",exotic=["porsche","ferrari","supra","gtr"].includes(type);
    const belt=box?.34:cargo?.37:cyber?.28:exotic?.19:.25,base=.07;
    const ring=[[-a.nose,.5],[a.nose,.5],[.50,.34],[.50,-.34],[a.tail,-.5],[-a.tail,-.5],[-.50,-.34],[-.50,.34]];
    // Tire sidewalls and rims are projected with the same yaw as the shell.
    function wheel(side,b){const pts=[],inner=[];for(let i=0;i<16;i++){const t=2*Math.PI*i/16,rad=.17;pts.push([side*.515,b+Math.sin(t)*w*rad/len,.17+Math.cos(t)*rad]);inner.push([side*.522,b+Math.sin(t)*w*.105/len,.17+Math.cos(t)*.105])}patch(pts,"#0a0d11");patch(inner,"#59636b");const hub=local(side*.524,b,.17);ctx.fillStyle="#171e24";ctx.beginPath();ctx.arc(hub.x,hub.y,Math.max(.5,w*.04*scale),0,Math.PI*2);ctx.fill()}
    for(const side of [-1,1])for(const b of (type==="truck"?[.35,-.19,-.36,-.43]:type==="bus"?[.33,-.35]:[.30,-.30]))wheel(side,b);
    const faces=[];
    const face=(pts,fill,stroke=null)=>{const avg=pts.reduce((sum,[u,v,y])=>{const [wx,wz,wh]=world(u*w,v*len,y*w);return sum+(custom&&opt.depth?opt.depth(wx,wz,wh):wz-wh*.20)},0)/pts.length;faces.push({pts,fill,stroke,avg})};
    for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];face([[p[0],p[1],base],[q[0],q[1],base],[q[0],q[1],belt],[p[0],p[1],belt]],i===4?dark:i===0?body:shade(color,i%2?.63:.86),"#0d141a55")}
    face(ring.map(([u,v])=>[u*.92,v*.97,belt+.045]),color);
    for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];face([[...p,belt],[...q,belt],[q[0]*.92,q[1]*.97,belt+.045],[p[0]*.92,p[1]*.97,belt+.045]],shade(color,i%2?1.12:.9))}
    if(type==="truck"){
      const cargoRoof=.86;
      for(const side of [-1,1])face([[side*.47,.11,belt],[side*.47,-.48,belt],[side*.47,-.48,cargoRoof],[side*.47,.11,cargoRoof]],shade("#b6c0c2",side===1?.74:.93));
      face([[-.47,-.48,belt],[.47,-.48,belt],[.47,-.48,cargoRoof],[-.47,-.48,cargoRoof]],"#818e96");
      face([[-.47,.11,cargoRoof],[.47,.11,cargoRoof],[.47,-.48,cargoRoof],[-.47,-.48,cargoRoof]],"#bac6c7","#e0e5e3");
      face([[-.43,.45,.52],[.43,.45,.52],[.43,.30,.78],[-.43,.30,.78]],glass);
      face([[-.43,.30,.78],[.43,.30,.78],[.43,.14,.78],[-.43,.14,.78]],top);
      for(const side of [-1,1]){face([[side*.43,.45,.52],[side*.43,.30,.78],[side*.43,.14,.78],[side*.43,.14,belt],[side*.43,.45,belt]],body);face([[side*.438,.39,.54],[side*.438,.29,.73],[side*.438,.18,.73],[side*.438,.18,.54]],glassDark)}
      face([[-.43,.455,belt],[.43,.455,belt],[.43,.455,.52],[-.43,.455,.52]],dark);
    }else if(type==="bus"){
      const roof=.91;
      for(const side of [-1,1]){
        face([[side*.48,.47,belt],[side*.48,-.47,belt],[side*.48,-.47,roof],[side*.48,.47,roof]],body);
        for(let i=0;i<5;i++){const z=.38-i*.174;face([[side*.485,z,.49],[side*.485,z-.145,.49],[side*.485,z-.145,.82],[side*.485,z,.82]],glassDark,"#8d9ba4")}
        face([[side*.487,.44,.41],[side*.487,-.45,.41],[side*.487,-.45,.46],[side*.487,.44,.46]],"#d8e6e2");
      }
      face([[-.46,.475,.48],[.46,.475,.48],[.46,.475,.83],[-.46,.475,.83]],glass);
      face([[-.46,-.475,.48],[.46,-.475,.48],[.46,-.475,.82],[-.46,-.475,.82]],glassDark);
      face([[-.47,.47,roof],[.47,.47,roof],[.47,-.47,roof],[-.47,-.47,roof]],top);
    }else{
      const fw=a.roof,rw=cyber?.43:a.roof,front=a.front,rear=a.rear,roof=a.tall+(cargo?.22:.18);
      const roofFront=cyber?front+.04:front-.09,roofRear=cyber?rear+.14:rear+.07;
      for(const side of [-1,1]){
        face([[side*.46,front,belt],[side*fw,roofFront,roof],[side*rw,roofRear,roof],[side*.46,rear,belt]],glassDark,"#5b6d7770");
        if(!cyber&&!exotic&&!cargo)face([[side*.46,-.07,belt],[side*fw,-.07,roof],[side*fw,-.10,roof],[side*.46,-.10,belt]],body);
      }
      face([[-.46,front,belt],[.46,front,belt],[fw,roofFront,roof],[-fw,roofFront,roof]],glass,"#8aabb54d");
      face([[-.46,rear,belt],[.46,rear,belt],[rw,roofRear,roof],[-rw,roofRear,roof]],glassDark,"#819ba34d");
      face([[-fw,roofFront,roof],[fw,roofFront,roof],[rw,roofRear,roof],[-rw,roofRear,roof]],cyber?"#aebcc2":type==="sport"?"#161f25":top,"#ffffff25");
      if(cargo){const y=roof+.03;face([[-.46,-.02,y],[.46,-.02,y],[.46,-.48,y],[-.46,-.48,y]],shade(color,1.18),"#ffffff33");face([[-.46,-.48,belt],[.46,-.48,belt],[.46,-.48,y],[-.46,-.48,y]],body)}
      if(cyber){face([[-.48,-.18,.34],[.48,-.18,.34],[.47,-.46,.30],[-.47,-.46,.30]],"#75858d");face([[-.46,.43,belt],[.46,.43,belt],[fw,roofFront,roof],[-fw,roofFront,roof]],"#7d8f99")}
      if(type==="ferrari")face([[-.31,-.27,belt+.015],[.31,-.27,belt+.015],[.29,-.40,belt+.015],[-.29,-.40,belt+.015]],"#242b32");
      if(type==="supra")face([[-.38,-.39,belt+.11],[.38,-.39,belt+.11],[.38,-.45,belt+.11],[-.38,-.45,belt+.11]],dark);
      if(type==="gtr")face([[-.44,-.42,belt+.10],[.44,-.42,belt+.10],[.44,-.48,belt+.10],[-.44,-.48,belt+.10]],"#19232a");
    }
    faces.sort((a,b)=>b.avg-a.avg);for(const f of faces)patch(f.pts,f.fill,f.stroke);
    if(custom){const side=opt.nearSide||1;for(const b of (type==="truck"?[.35,-.19,-.36,-.43]:type==="bus"?[.33,-.35]:[.30,-.30]))wheel(side,b)}
    if(custom||scale>.7){
      for(const side of [-1,1]){
        if(!cargo&&!cyber){
          patch([[side*.493,.18,belt-.10],[side*.493,-.24,belt-.10],[side*.493,-.24,belt-.082],[side*.493,.18,belt-.082]],shade(color,.62));
          patch([[side*.494,-.055,.10],[side*.494,-.055,belt],[side*.494,-.071,belt],[side*.494,-.071,.10]],shade(color,.55));
          patch([[side*.49,a.front-.02,belt+.04],[side*.57,a.front-.05,belt+.07],[side*.57,a.front-.11,belt+.07],[side*.49,a.front-.11,belt+.04]],top);
        }
        if(type==="truck"){for(let j=0;j<4;j++){const v=.04-j*.12;patch([[side*.472,v,belt+.07],[side*.472,v-.009,belt+.07],[side*.472,v-.009,.82],[side*.472,v,.82]],"#8b999f")}}
      }
    }
    // Hood/trunk trim, the model-specific lamp signatures and rear fascia.
    if(!cargo&&!box){patch([[-.24,.39,belt+.008],[.24,.39,belt+.008],[.20,.34,belt+.008],[-.20,.34,belt+.008]],shade(color,1.13))}
    if(type==="sport"){for(const k of [-1,1])patch([[k*.04,.501,.11],[k*.18,.501,.11],[k*.18,.501,.22],[k*.04,.501,.22]],"#10171c")}
    if(type==="suv"){const spare=local(0,-.52,.38);ctx.fillStyle="#13191e";ctx.beginPath();ctx.ellipse(spare.x,spare.y,w*.19*scale,w*.16*scale,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#65737b";ctx.lineWidth=Math.max(.6,scale);ctx.stroke()}
    const pulse=opt.shield?(data.reduce?.7:(Math.sin((m?.time||0)*Math.PI*3.6)>0?1:.22)):0;
    for(const side of [-1,1]){
      const head=opt.shield&&pulse>.5?"#ffffff":"#cedce3";
      if(type==="cyber"){patch([[-.43,.503,belt-.02],[.43,.503,belt-.02],[.43,.503,belt+.01],[-.43,.503,belt+.01]],head);patch([[-.44,-.503,belt-.02],[.44,-.503,belt-.02],[.44,-.503,belt+.01],[-.44,-.503,belt+.01]],"#ff414d");break}
      if(type==="gtr"){for(const j of [.22,.39]){const p=local(side*j,-.504,.17);ctx.fillStyle="#ff465a";ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.8,w*.065*scale),0,Math.PI*2);ctx.fill();ctx.fillStyle="#5c1827";ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.25,w*.027*scale),0,Math.PI*2);ctx.fill()}}
      else if(type==="porsche"||type==="ferrari"){patch([[side*.15,-.505,.12],[side*.45,-.505,.12],[side*.45,-.505,.18],[side*.15,-.505,.18]],"#ff4252")}
      else{patch([[side*.21,-.504,.10],[side*.45,-.504,.10],[side*.45,-.504,belt-.01],[side*.23,-.504,belt-.01]],"#f44e5a")}
      if(type==="porsche"||box){const p=local(side*.32,.42,belt+.015);ctx.fillStyle=head;ctx.beginPath();ctx.ellipse(p.x,p.y,Math.max(.6,w*.09*scale),Math.max(.5,w*.065*scale),0,0,Math.PI*2);ctx.fill()}
      else patch([[side*.16,.502,belt-.07],[side*.42,.502,belt-.07],[side*.42,.502,belt+.005],[side*.20,.502,belt+.005]],head);
      if(!custom&&quality>=.85&&scale>.55){const rear=local(side*.33,-.51,.15);glows(rear.x,rear.y,7*scale,"#ff273848");if(opt.shield&&pulse>.5){const p=local(side*.32,.50,belt);glows(p.x,p.y,10*scale,"#c9eeff99")}}
      if(opt.yield&&Math.sin((m?.time||0)*Math.PI*3)>0){const p=local(side*.43,-.51,.12);glows(p.x,p.y,5*scale,"#ffbc4ab0")}
    }
    if(opt.shield){const roof=a.tall+.23,p=local(0,-.03,roof);glows(p.x,p.y,Math.max(3,19*scale),pulse>.5?"#299bffad":"#2168ff35");patch([[-.15,.01,roof],[.15,.01,roof],[.15,-.09,roof],[-.15,-.09,roof]],"#4299ff");patch([[-.09,.005,roof+.02],[.09,.005,roof+.02],[.09,-.07,roof+.02],[-.09,-.07,roof+.02]],pulse>.5?"#d4f5ff":"#3676cc")}
  }
  function themeFor(t){return data.theme==="auto"?["night","day","coast","snow"][Math.floor(t/32)%4]:data.theme}
  const backdropCache=new Map();
  function backdrop(theme){
    if(backdropCache.has(theme))return backdropCache.get(theme);
    const layer=document.createElement("canvas");layer.width=C.W*2;layer.height=420;
    const saved=ctx;ctx=layer.getContext("2d");ctx.setTransform(2,0,0,2,0,0);
    const night=theme==="night",p=palettes[theme];
    const sky=ctx.createLinearGradient(0,0,0,210);sky.addColorStop(0,night?"#0b111c":theme==="snow"?"#596c85":"#42687f");sky.addColorStop(.72,night?"#35374b":theme==="coast"?"#f1ae83":"#b9d1d1");sky.addColorStop(1,p.ground);rect(0,0,C.W,210,sky);
    if(night){for(let i=0;i<31;i++){const x=i*15-13,bh=14+(i*37%54),bw=9+i*17%11;rect(x,horizon+25-bh,bw,bh,"#17212b");for(let j=0;j<bh/10;j++)for(let k=0;k<2;k++)if((i+j+k)%3!==0)rect(x+2+k*4,horizon+29-bh+j*9,2,3,"#d1a96a99")}}
    else{polygon([{x:0,y:180},{x:0,y:100},{x:62,y:69},{x:133,y:139},{x:183,y:93},{x:237,y:147},{x:311,y:65},{x:420,y:124},{x:420,y:200}],theme==="snow"?"#b8c5ce":theme==="coast"?"#526a70":"#63857a");if(theme==="snow")polygon([{x:230,y:130},{x:311,y:65},{x:362,y:105},{x:315,y:90},{x:290,y:114}],"#ecf0f3")}
    ctx=saved;backdropCache.set(theme,layer);return layer;
  }
  function roadDraw(distance,time,lanes){
    const theme=themeFor(time),night=theme==="night",p=palettes[theme],left=25,right=395,roadW=370,lw=roadW/lanes;
    rect(0,0,C.W,C.H,p.ground);ctx.drawImage(backdrop(theme),0,0,C.W,210);
    const far=2400,near=-250;
    ground([[-700,far],[1100,far],[1100,near],[-700,near]],p.grass);
    ground([[left-28,far],[right+28,far],[right+28,near],[left-28,near]],night?"#26303a":"#68716f");
    const asphalt=ctx.createLinearGradient(0,130,0,720);asphalt.addColorStop(0,night?"#464956":"#777b80");asphalt.addColorStop(.44,night?"#252d36":"#50565e");asphalt.addColorStop(1,night?"#151c25":"#3e454d");
    ground([[left,far],[right,far],[right,near],[left,near]],asphalt);
    for(let i=0;i<lanes;i++){const x=left+i*lw;ground([[x+lw*.12,far],[x+lw*.30,far],[x+lw*.30,near],[x+lw*.12,near]],"#0c10161a");ground([[x+lw*.72,far],[x+lw*.79,far],[x+lw*.79,near],[x+lw*.72,near]],"#e0e6e009")}
    for(const x of [left,right])ground([[x-1.6,far],[x+1.6,far],[x+1.6,near],[x-1.6,near]],p.edge);
    const spacing=142,shift=distance%spacing;
    ctx.beginPath();for(let i=1;i<lanes;i++){const x=left+i*lw;for(let z=far-shift;z>near;z-=spacing){const a=projection(x-1.2,z),b=projection(x+1.2,z),c=projection(x+1.2,z-60),d=projection(x-1.2,z-60);ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath()}}
    ctx.fillStyle=night?"#c3cad0a9":"#f2f1e9c9";ctx.fill();
    const lampStep=320,offset=distance%lampStep;
    for(let z=far-offset;z>near;z-=lampStep){
      for(const side of [-1,1]){
        const x=side<0?left-20:right+20,base=projection(x,z),top=projection(x,z,night?120:56),arm=projection(x-side*25,z,night?120:56);
        if(night){line(base.x,base.y,top.x,top.y,"#68747b",Math.max(.7,2.4*base.s));line(top.x,top.y,arm.x,arm.y,"#88939b",Math.max(.7,2*base.s));if(quality>=.85||z<900)glows(arm.x,arm.y,24*base.s,"#ffc97d7a");line(arm.x-5*base.s,arm.y,arm.x+5*base.s,arm.y,"#ffe3b5",2.5*base.s);const pool=projection(x-side*52,z);if(quality>=.85||z<600)glows(pool.x,pool.y,55*base.s,"#e8b5691d")}
        else{const col=theme==="snow"?"#dbe6e7":theme==="coast"?"#6a8b78":"#385c4d";polygon([{x:base.x,y:base.y},{x:top.x-9*base.s,y:top.y+11*base.s},{x:top.x,y:top.y-14*base.s},{x:top.x+9*base.s,y:top.y+11*base.s}],col)}
        const rail=projection(x,z,13),rail2=projection(x,z-lampStep,13);line(rail.x,rail.y,rail2.x,rail2.y,"#8d9ba175",Math.max(.5,2.4*base.s));line(base.x,base.y,rail.x,rail.y,"#a0a9ac80",Math.max(.5,base.s))
      }
    }
    return {left,lw,theme};
  }
  function headBeams(x,w,len,yaw){
    const pulse=data.reduce?.55:(Math.sin(m.time*Math.PI*3.6)>0?1:.16);
    const c=Math.cos(yaw),s=Math.sin(yaw),point=(a,b)=>projection(x+a*c+b*s,b*c-a*s,0);
    ctx.save();ctx.globalCompositeOperation="screen";
    for(const side of [-1,1]){
      const a=side*w*.32,start=point(a,len*.49),end=point(a,len*.49+460);
      const g=ctx.createLinearGradient(start.x,start.y,end.x,end.y);g.addColorStop(0,"rgba(202,235,255,"+(.52*pulse)+")");g.addColorStop(.27,"rgba(123,195,255,"+(.34*pulse)+")");g.addColorStop(1,"rgba(102,170,255,0)");
      polygon([point(a-2,len*.49),point(a+2,len*.49),point(a+72,len*.49+460),point(a-72,len*.49+460)],g);
      const core=ctx.createLinearGradient(start.x,start.y,end.x,end.y);core.addColorStop(0,"rgba(235,249,255,"+(.72*pulse)+")");core.addColorStop(1,"rgba(125,194,255,0)");polygon([point(a-1,len*.49),point(a+1,len*.49),point(a+22,len*.49+380),point(a-22,len*.49+380)],core);
    }ctx.restore()
  }
  function draw(){
    ctx.setTransform(renderScaleX,0,0,renderScaleY,0,0);
    const lanes=m?m.lanes:data.lanes,time=m?m.time:0,distance=m?m.distance:0;
    const {left,lw,theme}=roadDraw(distance,time,lanes);const xFor=l=>left+(l+.5)*lw;
    if(!m)return;
    const px=xFor(m.x),pw=lw*E.widthInLanes(m.car,lanes),paint=E.paints.find(p=>p.id===data.paint);
    // World-space skid marks persist behind the vehicle instead of moving with it.
    if(!data.reduce){for(let i=1;i<trails.length;i++){const a=trails[i-1],b=trails[i];if(b.d-a.d>45)continue;const fade=clamp(1-(m.distance-b.d)/340,0,1);for(const side of [-1,1]){const p=projection(a.x+side*pw*.34,a.d-m.distance-m.car.length*.30),q=projection(b.x+side*pw*.34,b.d-m.distance-m.car.length*.30);line(p.x,p.y,q.x,q.y,"rgba(5,9,13,"+fade*.52+")",2.5*q.s)}}for(let i=0;i<trails.length;i+=quality<.85?6:3){const p=trails[i],age=(m.distance-p.d)/320;if(age<0||age>1)continue;const q=projection(p.x+Math.sin(i*2.7)*12,p.d-m.distance-m.car.length*.35);glows(q.x,q.y,(8+age*22)*q.s,"rgba(179,193,201,"+((1-age)*.18)+")")}}
    if(m.shield>0)headBeams(px,pw,m.car.length,m.angle);
    if(m.nitro>0&&!data.reduce){for(const k of [-1,1]){const a=projection(px+k*pw*.26,-m.car.length*.43),b=projection(px+k*pw*.26,-m.car.length*.43-48);const g=ctx.createLinearGradient(a.x,a.y,b.x,b.y);g.addColorStop(0,"#ecfbff");g.addColorStop(.35,"#52b9ffbf");g.addColorStop(1,"#2599ff00");polygon([{x:a.x-3,y:a.y},{x:a.x+3,y:a.y},{x:b.x+5,y:b.y},{x:b.x-5,y:b.y}],g)}}
    for(const p of m.pickupsList){if(p.taken)continue;const z=p.at-m.distance;if(z< -150||z>2000)continue;const v=projection(xFor(p.lane),z,8);ctx.save();ctx.translate(v.x,v.y);ctx.rotate(Math.PI/4);const color=p.type==="shield"?"#6abfff":"#c6fa61";glows(0,0,15*v.s,color+"55");round(-8*v.s,-8*v.s,16*v.s,16*v.s,3*v.s,color,"#e5f4fa");ctx.restore();ctx.font="900 "+Math.max(7,11*v.s)+"px system-ui";ctx.textAlign="center";ctx.fillStyle="#14202b";ctx.fillText(p.type==="shield"?"S":"N",v.x,v.y+3*v.s)}
    const objects=m.vehicles.map(c=>({c,z:E.relative(c,m.distance)})).filter(a=>a.z> -220&&a.z<1900);
    objects.push({c:null,z:0});objects.sort((a,b)=>b.z-a.z);
    for(const {c,z} of objects){
      if(!c){if(m.inv>0&&!data.reduce&&Math.floor(m.time*8)%2===0)ctx.globalAlpha=.72;meshCar(px,0,pw,m.car.length,paint?.color||m.car.color,m.car.id,m.angle,{shield:m.shield>0,player:true});ctx.globalAlpha=1;continue}
      const angle=c.yieldLane!==null?clamp((c.yieldLane-c.visualLane)*.8,-.44,.44):(c.yaw||0);
      if(m.shield>0&&Math.abs(z)<(m.car.length+c.length)/2+45&&Math.abs(m.x-c.visualLane)<.65)ctx.globalAlpha=.48;
      meshCar(xFor(c.visualLane),z,lw*E.widthInLanes(c,lanes),c.length,c.color,c.type,angle,{yield:c.yieldLane!==null&&Math.abs(c.yieldLane-c.visualLane)>.04});ctx.globalAlpha=1;
    }
    for(const f of fx){ctx.globalAlpha=clamp(f.ttl/.35,0,1);ctx.font="900 italic 14px system-ui";ctx.textAlign="center";ctx.lineWidth=4;ctx.strokeStyle="#10161d";ctx.strokeText(f.text,clamp(f.x,65,355),f.y);ctx.fillStyle=f.color;ctx.fillText(f.text,clamp(f.x,65,355),f.y);ctx.globalAlpha=1}
    if(flash>0&&!data.reduce){ctx.strokeStyle="rgba(255,73,91,"+Math.min(.5,flash)+")";ctx.lineWidth=6;ctx.strokeRect(4,4,C.W-8,C.H-8)}
    if($("location").textContent!==t(names[theme]))$("location").textContent=t(names[theme]);
  }
  function setText(node,value){value=String(value);if(node.textContent!==value)node.textContent=value}
  function setAttribute(node,name,value){value=String(value);if(node.getAttribute(name)!==value)node.setAttribute(name,value)}
  function setCharge(node,value){value=String(value);if(node.style.getPropertyValue("--charge")!==value)node.style.setProperty("--charge",value)}
  function hud(){
    if(!m)return;
    const hp=Math.max(0,m.hp),health=$("healthTrack");
    setText($("hp"),hp+"/"+m.maxHp);setAttribute(health,"aria-valuemax",m.maxHp);setAttribute(health,"aria-valuenow",hp);
    for(let i=0;i<health.children.length;i++){const pip=health.children[i];pip.hidden=i>=m.maxHp;pip.classList.toggle("filled",i<hp)}
    $("hud").classList.toggle("critical",hp===1);
    setText($("score"),number(m.score));setAttribute($("score"),"data-digits",String(number(m.score).length));setText($("combo"),"×"+m.combo);
    setText($("distance"),distance(Math.floor(m.distance/10)));setText($("timer"),m.mode==="sprint"?seconds(Math.max(0,Math.ceil(60-m.time))):Math.floor(m.time/60)+":"+String(Math.floor(m.time)%60).padStart(2,"0"));
    const nitro=$("nitro"),shield=$("shield"),drift=$("drift");
    setCharge(nitro,m.nitro>0?m.nitro/3.8:m.nitroCharge/100);setCharge(shield,m.shield>0?m.shield/6:m.shieldCharges/3);setCharge(drift,m.driftArm>0?m.driftArm/1.6:0);
    nitro.disabled=m.nitro>0||m.nitroCharge<100;shield.disabled=m.shield>0||!m.shieldCharges;
    nitro.classList.toggle("active",m.nitro>0);shield.classList.toggle("active",m.shield>0);drift.classList.toggle("armed",m.driftArm>0);
    setAttribute(drift,"aria-pressed",m.driftArm>0);
    setText($("nitroText"),m.nitro>0?seconds(m.nitro.toFixed(1)):Math.floor(m.nitroCharge)+"%");
    setText($("shieldText"),m.shield>0?seconds(m.shield.toFixed(1)):m.shieldCharges);
    setText($("driftText"),t(m.driftArm>0?"ГОТОВ":"Ожидание"));
    setText($("flowHud"),t(({easy:"ЛЁГКИЙ",normal:"СРЕДНИЙ",hard:"СЛОЖНЫЙ"})[m.difficulty]));
  }
  function processEvents(){for(const e of m.events){if(e.type==="pass")continue;const colors={hit:"#ff7785",close:"#d2f6b3",drift:"#f8d17d",nitro:"#78c9ff",shield:"#7ce6e5",clean:"#d2f6b3"};fx.push({text:t(({close:"БЛИЗКО ",drift:"",clean:"ЧИСТО "}[e.type]||""))+t(e.text),x:25+(m.x+.5)*370/m.lanes,y:C.playerY-45-fx.length*8,ttl:1,color:colors[e.type]||"#ffffff"});if(["hit","close","drift","nitro","shield","finish"].includes(e.type))sound(e.type);if(e.type==="hit"){flash=.7;vibrate(50)}else if(e.type==="drift")vibrate(12)}m.events.length=0;fx=fx.slice(-10)}
  function loop(now){
    raf=null;const raw=Math.max(0,(now-last)/1000),dt=Math.min(.10,raw);last=now;
    if(state==="playing"&&m){
      if(raw>0&&raw<.25){frameCount++;frameElapsed+=raw}
      if(frameElapsed>=2){
        const fps=frameCount/frameElapsed,cost=drawCost/Math.max(1,frameCount);if(perfMode)perfLabel.textContent=Math.round(fps)+" FPS · "+cost.toFixed(1)+" ms · "+Math.round(quality*100)+"% "+t("разрешение");
        slowWindows=fps<52&&cost>8?slowWindows+1:0;fastWindows=fps>=58&&cost<9?fastWindows+1:0;
        const next=slowWindows>=2?Math.max(.60,quality-.15):fastWindows>=4?Math.min(1,quality+.10):quality;
        if(next!==quality){quality=next;slowWindows=fastWindows=0;resize()}
        frameCount=0;frameElapsed=0;drawCost=0;
      }
      acc+=dt;while(acc>=1/120){acc-=1/120;E.tick(m,1/120);if(m.ended){finish();break}}
      processEvents();
      if(m.move?.drift&&!data.reduce&&(!trails.length||m.distance-trails[trails.length-1].d>9))trails.push({x:25+(m.x+.5)*370/m.lanes,d:m.distance});
      trails=trails.filter(p=>m.distance-p.d<340);for(const f of fx){f.ttl-=dt;f.y-=dt*38}fx=fx.filter(f=>f.ttl>0);flash=Math.max(0,flash-dt*3);
      const targetX=data.reduce?0:(m.x-(m.lanes-1)/2)*370/m.lanes*.16,targetZoom=data.reduce?1:m.nitro>0?.96:1;
      cameraX+=(targetX-cameraX)*(1-Math.exp(-dt*7));cameraZoom+=(targetZoom-cameraZoom)*(1-Math.exp(-dt*5));
      if(now-lastHud>=100){hud();lastHud=now}dirty=true;
    }
    if(dirty){const begin=performance.now();draw();if(state==="playing")drawCost+=performance.now()-begin;dirty=false}if(state==="playing"&&raf===null)raf=requestAnimationFrame(loop)
  }
  const menus=[];
  function syncMenus(){for(const item of menus){item.label.textContent=item.select.selectedOptions[0]?.textContent||""}}
  function closeMenus(except){for(const item of menus)if(item!==except){item.popup.hidden=true;item.trigger.setAttribute("aria-expanded","false")}}
  for(const select of document.querySelectorAll(".select-wrap select")){
    const wrap=select.parentElement,trigger=document.createElement("button"),label=document.createElement("span"),popup=document.createElement("div");
    trigger.type="button";trigger.className="select-trigger";label.id=select.id==="car"?"garageLabel":select.id+"Value";trigger.setAttribute("aria-describedby",label.id);trigger.setAttribute("aria-label",select.getAttribute("aria-label"));trigger.setAttribute("aria-haspopup","listbox");trigger.setAttribute("aria-expanded","false");trigger.setAttribute("aria-controls","list-"+select.id);trigger.append(label);trigger.insertAdjacentHTML("beforeend","<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m6 9 6 6 6-6\"/></svg>");
    popup.id="list-"+select.id;popup.className="select-menu";popup.hidden=true;popup.setAttribute("role","listbox");popup.setAttribute("aria-label",select.getAttribute("aria-label"));wrap.append(trigger,popup);wrap.classList.add("enhanced");select.tabIndex=-1;select.setAttribute("aria-hidden","true");
    const item={select,trigger,label,popup};menus.push(item);
    const open=()=>{closeMenus(item);popup.replaceChildren();for(const option of select.options){const b=document.createElement("button");b.type="button";b.setAttribute("role","option");b.setAttribute("aria-selected",String(option.selected));b.textContent=option.textContent;b.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event("change",{bubbles:true}));syncMenus();closeMenus();trigger.focus()};popup.append(b)}popup.hidden=false;trigger.setAttribute("aria-expanded","true");const bounds=wrap.getBoundingClientRect(),viewport=$("menuScroll").getBoundingClientRect(),below=viewport.bottom-bounds.bottom-10,above=bounds.top-viewport.top-10,up=below<Math.min(popup.scrollHeight,210)&&above>below;popup.classList.toggle("up",up);popup.style.maxHeight=Math.max(44,Math.min(210,up?above:below))+"px";const selected=popup.querySelector('[aria-selected="true"]')||popup.firstElementChild;if(selected){selected.focus({preventScroll:true});popup.scrollTop=Math.max(0,selected.offsetTop-(popup.clientHeight-selected.offsetHeight)/2)}};
    trigger.onclick=()=>popup.hidden?open():closeMenus();trigger.addEventListener("keydown",e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();open()}});
    popup.addEventListener("keydown",e=>{const a=[...popup.children],i=a.indexOf(document.activeElement);if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeMenus();trigger.focus()}else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();a[(i+(e.key==="ArrowDown"?1:-1)+a.length)%a.length]?.focus()}else if(e.key==="Home"||e.key==="End"){e.preventDefault();a[e.key==="Home"?0:a.length-1]?.focus()}else if(e.key==="Tab"){closeMenus();trigger.focus({preventScroll:true})}});
  }
  document.addEventListener("pointerdown",e=>{if(!e.target.closest(".select-wrap"))closeMenus()});
  $("menuScroll").addEventListener("scroll",()=>{const v=$("menuScroll").getBoundingClientRect();for(const item of menus){if(item.popup.hidden)continue;const r=item.trigger.getBoundingClientRect();if(r.bottom<=v.top||r.top>=v.bottom){item.popup.hidden=true;item.trigger.setAttribute("aria-expanded","false")}}},{passive:true});
  function syncFlow(){for(const b of $("difficulty").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.flow===data.difficulty))}
  for(const b of $("difficulty").querySelectorAll("button"))b.onclick=()=>{data.difficulty=b.dataset.flow;syncFlow();persist();refreshWallet()};
  const effectiveControls=()=>data.controlMode==="auto"?(mobileDevice?"swipe":"keyboard"):data.controlMode;
  function guide(){const mode=effectiveControls(),keyboard=mode==="keyboard";$("guideTouch").hidden=keyboard;$("guideDesktop").hidden=!keyboard;$("guideMove").textContent=t(mode==="swipe"?"Свайп / тап":"Экранные стрелки");$("guideDrift").textContent=t(mode==="swipe"?"Drift + свайп":"Drift + стрелка")}
  function syncControls(){const mode=effectiveControls(),swipe=mode==="swipe",keyboard=mode==="keyboard";$("left").hidden=swipe;$("right").hidden=swipe;$("controls").classList.toggle("swipe-only",swipe);stage.classList.toggle("keyboard-controls",keyboard);stage.dataset.controls=mode;for(const b of document.querySelectorAll("[data-control-mode]"))setAttribute(b,"aria-pressed",b.dataset.controlMode===data.controlMode);guide()}
  for(const button of document.querySelectorAll("[data-control-mode]"))button.addEventListener("click",()=>{data.controlMode=button.dataset.controlMode;persist();syncControls()});
  function preview(){
    const p=$("preview"),bounds=p.getBoundingClientRect();if(menu.hidden)return;const d=Math.min(window.devicePixelRatio||1,2),cw=Math.max(1,bounds.width||420),ch=Math.max(1,bounds.height||172);
    p.width=Math.round(cw*d);p.height=Math.round(ch*d);const pc=p.getContext("2d"),saved=ctx;ctx=pc;ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,cw,ch);
    const car=E.cars.find(c=>c.id===data.car)||E.cars[1],paint=E.paints.find(p=>p.id===data.paint),idx=E.cars.indexOf(car);
    // Orthographic three-quarter view: orthonormal horizontal/depth axes and elevation.
    const yaw=.89,elevation=.33,ax=Math.sin(yaw),az=Math.cos(yaw),sin=Math.sin(elevation),cos=Math.cos(elevation);
    const width=E.nominalWidth(car);
    const scale=Math.min((cw-100)/(car.length*ax+width*az+10),(ch-36)/(car.length*az*sin+width*ax*sin+width*.91*cos+8));
    const s=Math.max(.5,scale),centerY=ch*.60;
    const studio=(x,z,height=0)=>({x:cw/2+(z*ax-x*az)*s,y:centerY+(x*ax+z*az)*sin*s-height*cos*s,s});
    const depth=(x,z,height)=>-(x*ax+z*az)*cos-height*sin;
    const floor=ctx.createRadialGradient(cw/2,ch*.64,3,cw/2,ch*.64,cw*.42);floor.addColorStop(0,"#a4c5b33b");floor.addColorStop(1,"#14201d00");rect(0,0,cw,ch,floor);
    for(const z of [-1,1]){const a=studio(-width*.94,z*car.length*.57),b=studio(width*.94,z*car.length*.57);line(a.x,a.y,b.x,b.y,"#b2f36b48",1.3)}
    ctx.fillStyle="#0008";ctx.beginPath();ctx.ellipse(cw/2,centerY+7,car.length*s*.48,Math.max(4,car.length*s*.105),0,0,Math.PI*2);ctx.fill();
    meshCar(0,0,width,car.length,paint?.color||car.color,car.id,0,{project:studio,depth,nearSide:1});
    ctx=saved;$("garageLabel").textContent=carName(car);$("carIndex").textContent=(idx+1)+" / "+E.cars.length;
  }
  function stepCar(dir){const i=E.cars.findIndex(c=>c.id===data.car);data.car=E.cars[(i+dir+E.cars.length)%E.cars.length].id;$("car").value=data.car;persist();syncMenus();refreshWallet();preview()}
  $("prevCar").onclick=()=>stepCar(-1);$("nextCar").onclick=()=>stepCar(1);window.addEventListener("resize",()=>{if(state==="menu")preview()});if(window.ResizeObserver)new ResizeObserver(()=>{if(state==="menu")preview()}).observe($("preview"));
  const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;let installPrompt=null;if(ios&&!standalone&&location.protocol!=="file:")$("install").hidden=false;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("install").hidden=false});$("install").onclick=async()=>{if(!installPrompt){if(ios)notify("Safari: Поделиться → На экран «Домой»");return}try{await installPrompt.prompt();installPrompt=null;$("install").hidden=true}catch{installPrompt=null;$("install").hidden=true;notify("Не удалось открыть установку")}};window.addEventListener("appinstalled",()=>{$("install").hidden=true;installPrompt=null;if(state==="menu")notify("Игра установлена")});
  if("serviceWorker" in navigator&&location.protocol!=="file:")window.addEventListener("load",async()=>{
    try{
      const registration=await navigator.serviceWorker.register("./sw.js");
      const ready=()=>{updateReady=true;if(state==="menu"&&!saveProblem)notify("Обновление готово. Закройте все вкладки игры и откройте её снова.")};
      const watch=worker=>{if(!worker)return;const changed=()=>{if(worker.state==="installed"&&navigator.serviceWorker.controller)ready()};worker.addEventListener("statechange",changed);changed()};
      if(registration.waiting&&navigator.serviceWorker.controller)ready();
      watch(registration.installing);
      registration.addEventListener("updatefound",()=>watch(registration.installing));
    }catch(error){console.warn("PWA",error)}
  });
  applyLanguage();setState("menu");
  if(new URLSearchParams(location.search).has("test")){try{console.info("Self-test:",E.tests());if(!saveProblem)notify("Самопроверка пройдена")}catch(e){console.error("Self-test failed:",e);notify("Ошибка самопроверки")}}
})(ShashkiEngine, ShashkiProgress);
