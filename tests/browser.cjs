const assert=require("node:assert/strict");
const fs=require("node:fs");
const http=require("node:http");
const path=require("node:path");
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const base=process.env.GAME_URL||"http://127.0.0.1:4173/";
const screenshotDir="test-artifacts";

async function smoke(browser,mobile){
  const context=await browser.newContext(mobile?{...devices["Pixel 7"],viewport:{width:390,height:844},deviceScaleFactor:2,locale:"ru-RU",serviceWorkers:"allow"}:{viewport:{width:1280,height:900},locale:"en-US",serviceWorkers:"allow"});
  const errors=[];
  try{
    await context.addInitScript(({mobile})=>{
      if(!localStorage.getItem("shashki.mvp.v1"))localStorage.setItem("shashki.mvp.v1",JSON.stringify({car:"sedan",lanes:12,difficulty:"hard",sound:false,coins:230}));
    },{mobile});
    const observe=page=>{
      page.on("pageerror",error=>{errors.push(String(error));console.error("Page error:",error)});
      page.on("console",message=>{if(["error","warning"].includes(message.type()))console.log("Browser:",message.text())});
      page.on("requestfailed",request=>console.error("Request failed:",request.url(),request.failure()?.errorText));
      return page;
    };
    let page=observe(await context.newPage());
    const diagnostics=await context.newCDPSession(page);
    diagnostics.on("ServiceWorker.workerErrorReported",event=>console.error("Service worker error:",event.errorMessage));
    await diagnostics.send("ServiceWorker.enable");
    if(mobile)await diagnostics.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
    await page.goto(base+"?perf=1");
    await page.waitForFunction(()=>document.querySelector("#garageLabel")?.textContent.length>0);
    assert.deepEqual(errors,[],"uncaught startup errors");
    try{await page.waitForFunction(()=>navigator.serviceWorker.getRegistration().then(r=>r?.active?.state==="activated"),null,{timeout:30000})}
    catch(error){console.error("Worker status:",await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {installing:r?.installing?.state,waiting:r?.waiting?.state,active:r?.active?.state,caches:await caches.keys()}}));throw error}
    await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==="activated");
    const controlled=await page.reload();
    assert.ok(controlled?.fromServiceWorker(),"a fresh navigation must use the installed service worker");
    assert.ok(await page.evaluate(()=>navigator.serviceWorker.controller!==null),"the new document must be controlled");
    await page.locator("#menu").waitFor({state:"visible"});
    await page.waitForFunction(()=>document.querySelector("#garageLabel").textContent.length>0);
    const initial=mobile?"ru":"en",other=mobile?"en":"ru";
    const sloganFits=()=>page.locator("#menu .sub").evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length===1&&r.getBoundingClientRect().width<=e.clientWidth+1});
    assert.ok(await sloganFits(),"motto must fit in one line");
    assert.equal(await page.locator("html").getAttribute("lang"),initial);
    assert.equal(await page.locator(".wallet small").first().textContent(),mobile?"Монеты":"Coins");
    const toggle=page.locator("#languageToggle");
    assert.equal(await toggle.getAttribute("data-target"),other);
    assert.equal(await toggle.locator("svg:visible").count(),1);
    assert.equal(await toggle.locator("svg:visible").getAttribute("data-flag"),other);
    assert.equal((await toggle.innerText()).trim(),"");
    assert.equal(await page.locator("#dev").count(),0);
    assert.equal(await page.locator("#lanes").inputValue(),"12");
    assert.equal(await page.locator("#controlAuto").getAttribute("aria-pressed"),"true");
    const capabilities=await page.evaluate(()=>({ua:navigator.userAgent,touch:navigator.maxTouchPoints,coarse:matchMedia("(pointer: coarse)").matches,fine:matchMedia("(pointer: fine)").matches,width:innerWidth}));
    if(mobile)assert.ok(capabilities.touch>0&&/Android|Mobile/i.test(capabilities.ua),JSON.stringify(capabilities));
    assert.equal(await page.locator("#stage").getAttribute("data-controls"),mobile?"swipe":"keyboard",JSON.stringify(capabilities));
    assert.deepEqual(await page.locator("#lanes option").evaluateAll(nodes=>nodes.map(n=>Number(n.value))),Array.from({length:10},(_,i)=>i+3));
    await toggle.click();
    assert.equal(await toggle.getAttribute("data-target"),initial);
    assert.equal(await page.locator("html").getAttribute("lang"),other);
    assert.ok(await sloganFits(),"translated motto must fit in one line");
    assert.equal(await page.locator("#mode option").first().textContent(),mobile?"Endless":"Бесконечный");
    assert.equal(await page.locator("#mode + .select-trigger").getAttribute("aria-label"),mobile?"Mode":"Режим");
    assert.equal(await page.locator("#paint option").first().textContent(),mobile?"Factory":"Заводской");
    assert.equal(await page.locator("#start").innerText(),mobile?"PLAY":"ИГРАТЬ");
    assert.equal(await page.locator(".wallet > div").first().evaluate(el=>getComputedStyle(el).justifyContent),"center");
    await page.waitForFunction(value=>JSON.parse(localStorage.getItem("shashki.mvp.v1")).language===value,other);
    await page.reload();
    assert.equal(await page.locator("html").getAttribute("lang"),other,"manual locale survives reload");
    assert.equal(await toggle.getAttribute("data-target"),initial);
    await toggle.click();
    assert.equal(await page.locator("html").getAttribute("lang"),initial);
    assert.match(await page.locator("#menu").evaluate(e=>getComputedStyle(e).fontFamily),/Oswald/);
    assert.equal(await page.locator("#menu .car-rail #car + .select-trigger #garageLabel").count(),1);
    assert.equal(await page.locator("#menu .control-choice .pit-icon").count(),4);
    assert.equal(await page.locator("#difficulty [aria-pressed=true]").count(),1);
    assert.equal(await page.locator("#difficulty .flow-mark").count(),0);
    for(const id of ["mode","lanes","paint","theme","car"]){
      assert.equal(await page.locator("#"+id+" + .select-trigger").evaluate(e=>getComputedStyle(e).textAlign),"center");
    }
    assert.equal(await page.locator(".field-caption").first().evaluate(e=>getComputedStyle(e).justifyContent),"center");
    assert.equal(await page.locator(".control-field > .guide").count(),2);
    assert.equal(await page.locator(".control-field > .guide:visible").count(),1);
    const dockCheck=async()=>{
      const snapshot=()=>page.evaluate(()=>{
        const s=document.querySelector("#menuScroll"),d=document.querySelector(".launch-dock"),p=document.querySelector("#start"),i=document.querySelector("#install"),last=document.querySelector("#menu .version");
        return {scrollTop:s.scrollTop,max:s.scrollHeight-s.clientHeight,scrollBottom:s.getBoundingClientRect().bottom,dockTop:d.getBoundingClientRect().top,playTop:p.getBoundingClientRect().top,playBottom:p.getBoundingClientRect().bottom,dockBottom:d.getBoundingClientRect().bottom,installHidden:i.hidden,installBottom:i.getBoundingClientRect().bottom,lastBottom:last.getBoundingClientRect().bottom};
      });
      const before=await snapshot();
      await page.locator("#menuScroll").evaluate(e=>e.scrollTop=e.scrollHeight);
      const after=await snapshot();
      assert.ok(Math.abs(before.playTop-after.playTop)<1,"Play must stay fixed while scrolling");
      assert.ok(after.scrollBottom<=after.dockTop+1&&after.playBottom<=after.dockBottom+1,"dock must not overlap scrolling region");
      assert.ok(after.lastBottom<=after.scrollBottom+1,"last settings item must be reachable");
      if(!after.installHidden)assert.ok(after.installBottom<=after.dockBottom+1);
      await page.locator("#menuScroll").evaluate(e=>e.scrollTop=0);
    };
    await dockCheck();
    const choose=async(id,value)=>{
      const trigger=page.locator("#"+id+" + .select-trigger");
      await trigger.click();
      const index=await page.locator("#"+id+" option").evaluateAll((nodes,v)=>nodes.findIndex(n=>n.value===v),value);
      assert.ok(index>=0);
      assert.equal(await page.locator("#list-"+id+" [role=option]").first().evaluate(e=>getComputedStyle(e).textAlign),"center");
      await page.locator("#list-"+id+" [role=option]").nth(index).click();
      assert.equal(await page.locator("#"+id).inputValue(),value);
      assert.equal(await trigger.getAttribute("aria-expanded"),"false");
    };
    const toast=page.locator("#garageToast");
    const toastCheck=async(kind,message)=>{
      await page.waitForFunction(expected=>document.querySelector("#toastMessage").textContent===expected&&document.querySelector("#garageToast").classList.contains("visible"),message);
      await toast.waitFor({state:"visible"});
      assert.equal(await toast.getAttribute("data-kind"),kind);
      assert.equal(await page.locator("#toastMessage").textContent(),message);
      assert.equal(await page.locator("#notice").textContent(),message);
      assert.equal(await toast.locator("[data-toast-icon]:visible").count(),1);
      const bounds=await toast.boundingBox(),menu=await page.locator("#menu").boundingBox();
      assert.ok(bounds.y-menu.y<40,"notification must be anchored to the top");
    };
    await choose("paint","red");
    await toastCheck("success",mobile?"Цвет куплен!":"Paint purchased!");
    await choose("paint","stock");
    await page.locator("#buyPack").click();
    await toastCheck("success",mobile?"Дополнительный щит куплен":"Extra shield purchased");
    assert.equal(await page.locator("#packs").textContent(),"1");
    assert.equal(await page.locator("#wallet").textContent(),"10");
    assert.equal(await page.locator("#buyPack").isDisabled(),true);
    await page.locator("#paint + .select-trigger").click();
    const expensive=await page.locator("#paint option").evaluateAll(nodes=>nodes.findIndex(n=>n.value==="blue"));
    await page.locator("#list-paint [role=option]").nth(expensive).click();
    await toastCheck("warning",mobile?"Не хватает монет":"Not enough coins");
    assert.equal(await page.locator("#paint").inputValue(),"stock");
    await page.locator("#menuScroll").evaluate(e=>e.scrollTop=e.scrollHeight);
    await page.screenshot({path:screenshotDir+"/"+(mobile?"mobile":"desktop")+"-toast.png"});
    await toast.waitFor({state:"hidden",timeout:6000});
    assert.equal(await page.locator("#notice").textContent(),"");
    await page.locator("#usePack").check();await page.locator("#usePack").uncheck();
    await page.locator("#menuScroll").evaluate(e=>e.scrollTop=0);
    await choose("lanes","4");
    const laneTrigger=page.locator("#lanes + .select-trigger");
    await laneTrigger.focus();await page.keyboard.press("ArrowDown");
    assert.equal(await laneTrigger.getAttribute("aria-expanded"),"true");
    await page.keyboard.press("Escape");assert.equal(await laneTrigger.evaluate(e=>e===document.activeElement),true);
    await laneTrigger.press("ArrowDown");await page.keyboard.press("Tab");
    assert.equal(await laneTrigger.getAttribute("aria-expanded"),"false");
    assert.equal(await page.locator("#paint + .select-trigger").evaluate(e=>e===document.activeElement),true);
    await choose("lanes","12");
    await choose("mode","sprint");
    await choose("mode","endless");
    await choose("theme","night");
    await choose("theme","auto");
    const initialCar=await page.locator("#car").inputValue();
    const anotherCar=await page.locator("#car option").evaluateAll((nodes,v)=>nodes.find(n=>n.value!==v).value,initialCar);
    await choose("car",anotherCar);
    await choose("car",initialCar);
    const previews=new Set();
    for(let i=0;i<11;i++){
      previews.add(await page.locator("#preview").evaluate(c=>c.toDataURL()));
      await page.locator("#nextCar").click();
    }
    assert.equal(previews.size,11,"each garage vehicle must render a distinct preview");
    await page.locator("#menuScroll").evaluate(e=>e.scrollTop=0);
    await page.screenshot({path:screenshotDir+"/"+(mobile?"mobile":"desktop")+"-garage.png"});
    if(mobile){
      await page.setViewportSize({width:320,height:640});
      assert.ok(await sloganFits(),"motto must fit at 320px");
      const widthCheck=await page.locator("#menu .sheet").evaluate(e=>{
        const bounds=e.getBoundingClientRect();
        return {width:e.clientWidth,scroll:e.scrollWidth,overflow:[...e.querySelectorAll("*")].filter(n=>!n.hidden&&n.getBoundingClientRect().width>0&&n.getBoundingClientRect().right>bounds.right+1).map(n=>({tag:n.tagName,id:n.id,cls:typeof n.className==="string"?n.className:"svg",right:n.getBoundingClientRect().right})).slice(0,12)};
      });
      assert.ok(widthCheck.scroll<=widthCheck.width,JSON.stringify(widthCheck));
      await choose("lanes","3");
      await choose("lanes","12");
      await dockCheck();
      assert.equal(await page.locator("#start").isVisible(),true);
      await page.locator("#menuScroll").evaluate(e=>e.scrollTop=0);
      await page.screenshot({path:screenshotDir+"/mobile-320-garage.png"});
      await page.locator("#menuScroll").evaluate(e=>e.scrollTop=e.scrollHeight);
      await page.screenshot({path:screenshotDir+"/mobile-320-garage-bottom.png"});
      await page.setViewportSize({width:390,height:844});
    }
    // Exercise both dock heights without assuming the browser exposes a real install prompt.
    const install=page.locator("#install"),wasHidden=await install.evaluate(e=>e.hidden);
    await install.evaluate(e=>e.hidden=false);await dockCheck();
    await install.evaluate((e,hidden)=>e.hidden=hidden,wasHidden);await dockCheck();
    await page.locator("#start").click();
    await page.locator("#hud").waitFor({state:"visible"});
    assert.equal(await page.locator("#road").evaluate(e=>e===document.activeElement),true);
    assert.equal(await page.locator("#hp").textContent(),"3/3");
    assert.equal(await page.locator("#controls .control-key:visible").count(),mobile?0:5);
    assert.equal(await page.locator(".race-readout").first().evaluate(e=>getComputedStyle(e).textAlign),"center");
    assert.equal(await page.locator("#healthTrack .filled").count(),3);
    assert.equal(await page.locator("#healthTrack").getAttribute("aria-valuenow"),"3");
    assert.equal(await page.locator("#nitro").evaluate(e=>e.style.getPropertyValue("--charge")),"1");
    assert.equal(await page.locator(".power-meter").count(),2);
    assert.equal(await page.locator(".boost-dial .arc-fill").count(),1);
    assert.equal(await page.evaluate(async()=>{await document.fonts.ready;return [...document.fonts].some(f=>f.family==="Oswald"&&f.status==="loaded")}),true);
    assert.equal(await page.locator("#controls").evaluate(e=>e.scrollWidth<=e.clientWidth),true);
    await page.locator("#shield").click();
    await page.locator("#nitro").click();
    assert.equal(await page.locator("#nitro").evaluate(e=>getComputedStyle(e).opacity),"1");
    assert.equal(await page.locator("#shield").evaluate(e=>getComputedStyle(e).opacity),"1");
    await page.locator("#drift").click();
    assert.equal(await page.locator("#drift").getAttribute("aria-pressed"),"true");
    if(mobile){
      const road=await page.locator("#road").boundingBox();
      const cdp=await context.newCDPSession(page);
      const x=road.x+road.width*.45,y=road.y+road.height*.55;
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
      await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+65,y}]});
      await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      await cdp.detach();
    }else{
      await page.keyboard.press("ArrowRight");
      await page.locator("#left").click();
    }
    await page.waitForFunction(()=>document.querySelector("#drift").getAttribute("aria-pressed")==="false");
    await page.waitForFunction(()=>parseInt(document.querySelector("#distance").textContent,10)>0);
    await page.waitForTimeout(2200);
    await page.screenshot({path:screenshotDir+"/"+(mobile?"mobile":"desktop")+"-run.png"});
    if(mobile){
      await page.setViewportSize({width:320,height:640});
      assert.equal(await page.locator(".race-head").evaluate(e=>e.scrollWidth<=e.clientWidth),true);
      assert.equal(await page.locator(".race-telemetry").evaluate(e=>e.scrollWidth<=e.clientWidth),true);
      assert.equal(await page.locator("#controls").evaluate(e=>e.scrollWidth<=e.clientWidth),true);
      await page.screenshot({path:screenshotDir+"/mobile-320-run.png"});
      await page.setViewportSize({width:390,height:844});
    }
    await page.locator("#pauseBtn").click();
    await page.locator("#pause").waitFor({state:"visible"});
    assert.equal(await page.locator("#resume").evaluate(e=>e===document.activeElement),true);
    assert.equal(await page.locator("#pauseDistance").textContent(),await page.locator("#distance").textContent());
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.locator("#pauseControlButtons").evaluate(e=>e===document.activeElement),true);
    await page.keyboard.press("Tab");
    assert.equal(await page.locator("#resume").evaluate(e=>e===document.activeElement),true);
    assert.equal(await page.locator(".race-menu-heading").first().evaluate(e=>getComputedStyle(e).justifyContent),"center");
    assert.equal(await page.locator("#bank").evaluate(e=>getComputedStyle(e).textAlign),"center");
    for(const id of ["#bank","#quit","#home"]){
      assert.equal(await page.locator(id).evaluate(e=>getComputedStyle(e).textTransform),"uppercase");
      assert.match(await page.locator(id).evaluate(e=>getComputedStyle(e).fontFamily),/Oswald/);
    }
    assert.equal(await page.locator(".pause-controls-heading").evaluate(e=>getComputedStyle(e).textAlign),"center");
    assert.equal(await page.locator("#pauseControlStatus").count(),0);
    assert.equal(await page.locator("#pauseControlChoice .mode-icon").count(),4);
    assert.equal(await page.locator("#pauseControlChoice [aria-pressed=true]").count(),1);
    assert.equal(await page.locator(".summary-metric").first().evaluate(e=>getComputedStyle(e).justifyItems),"center");
    await page.screenshot({path:screenshotDir+"/"+(mobile?"mobile":"desktop")+"-pause.png"});
    if(mobile){
      await page.setViewportSize({width:320,height:640});
      assert.equal(await page.locator("#pauseControlChoice").evaluate(e=>e.scrollWidth<=e.clientWidth),true);
      assert.equal(await page.locator("#pause .race-menu-actions").evaluate(e=>e.scrollWidth<=e.clientWidth),true);
      await page.screenshot({path:screenshotDir+"/mobile-320-pause.png"});
      await page.setViewportSize({width:390,height:844});
    }
    const beforeMode=await page.locator("#pauseDistance").textContent();
    await page.locator("#pauseControlButtons").click();
    assert.equal(await page.locator("#stage").getAttribute("data-controls"),"buttons");
    assert.equal(await page.locator("#controlButtons").getAttribute("aria-pressed"),"true");
    assert.equal(await page.locator("#pauseDistance").textContent(),beforeMode);
    await page.locator("#resume").click();
    assert.equal(await page.locator("#road").evaluate(e=>e===document.activeElement),true);
    assert.equal(await page.locator("#controls .control-key:visible").count(),0);
    assert.equal(await page.locator("#left").isVisible(),true);
    await page.locator("#pauseBtn").click();
    await page.locator("#pauseControlKeyboard").click();
    await page.locator("#resume").click();
    assert.equal(await page.locator("#controls .control-key:visible").count(),5);
    await page.locator("#pauseBtn").click();
    await page.locator("#pauseControlAuto").click();
    assert.equal(await page.locator("#stage").getAttribute("data-controls"),mobile?"swipe":"keyboard");
    const distance=await page.locator("#distance").textContent();
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#distance").textContent(),distance);
    await page.locator("#resume").click();
    await page.locator("#pauseBtn").click();
    await page.locator("#bank").click();
    await page.locator("#result").waitFor({state:"visible"});
    assert.match(await page.locator("#finalCoins").textContent(),mobile?/монет/:/coins?$/);
    assert.equal(await page.locator("#stats .race-stat").count(),6);
    assert.equal(await page.locator("#stats .stat-icon").count(),6);
    assert.equal(await page.locator("#finalScore").getAttribute("aria-labelledby"),"resultScoreLabel");
    const resultLayout=()=>page.locator("#result").evaluate(root=>{
      const q=s=>root.querySelector(s), rect=s=>q(s).getBoundingClientRect(), font=s=>parseFloat(getComputedStyle(q(s)).fontSize);
      return {scoreCaption:font(".result-score-caption"),coins:font(".resultcoin"),headingGap:rect(".result-hero").top-rect(".race-menu-heading").bottom,statsGap:rect("#stats").top-rect(".result-hero").bottom,actionsGap:rect(".race-menu-actions").top-rect("#stats").bottom,icons:[...root.querySelectorAll(".stat-icon")].every(e=>e.getBoundingClientRect().width===24&&e.getBoundingClientRect().height===24)};
    });
    const layout=await resultLayout();
    assert.ok(layout.scoreCaption>=20&&layout.scoreCaption>layout.coins,"score caption must outrank coin reward");
    assert.ok(layout.headingGap>=18&&layout.statsGap>=24&&layout.actionsGap>=24,"result sections need visual separation");
    assert.ok(layout.icons,"all metric pictograms must share the same size");
    assert.match(await page.locator("#stats small").first().evaluate(e=>getComputedStyle(e).fontFamily),/Oswald/);
    assert.equal(await page.locator("#home").evaluate(e=>getComputedStyle(e).textTransform),"uppercase");
    assert.equal(await page.locator("#home").evaluate(e=>getComputedStyle(e).textAlign),"center");
    await page.screenshot({path:screenshotDir+"/"+(mobile?"mobile":"desktop")+"-result.png"});
    if(mobile){
      await page.setViewportSize({width:320,height:640});
      assert.equal(await page.locator("#stats").evaluate(e=>e.scrollWidth<=e.clientWidth),true);
      const compact=await resultLayout();
      assert.ok(compact.scoreCaption>compact.coins&&compact.headingGap>=18&&compact.statsGap>=20&&compact.actionsGap>=20);
      await page.locator("#home").scrollIntoViewIfNeeded();
      assert.equal(await page.locator("#home").isVisible(),true);
      await page.locator("#result").evaluate(e=>e.scrollTop=0);
      await page.screenshot({path:screenshotDir+"/mobile-320-result.png"});
      await page.setViewportSize({width:390,height:844});
    }
    await page.locator("#home").click();
    await page.locator("#menu").waitFor({state:"visible"});
    await page.locator("#controlSwipe").click();
    assert.equal(await page.locator("#controlSwipe").getAttribute("aria-pressed"),"true");
    if(!mobile)await page.locator("#controlButtons").click();
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    await page.waitForFunction(mode=>JSON.parse(localStorage.getItem("shashki.mvp.v1")).controlMode===mode,mobile?"swipe":"buttons");
    const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("shashki.mvp.v1")));
    assert.equal(stored.controlMode,mobile?"swipe":"buttons");
    assert.equal(stored.language,initial);
    assert.equal(stored.lanes,12);
    assert.equal("dev" in stored,false);
    assert.ok(Object.keys(stored.records).some(k=>k.startsWith("v4:")));
    if(mobile){
      await context.setOffline(true);
      const offlineResponse=await page.reload({waitUntil:"load"});
      assert.ok(offlineResponse?.fromServiceWorker(),"offline navigation must come from the service worker");
      await page.locator("#menu").waitFor({state:"visible"});
      assert.match(await page.locator("#menu").evaluate(e=>getComputedStyle(e).fontFamily),/Oswald/);
      assert.equal(await page.locator("#controlSwipe").getAttribute("aria-pressed"),"true");
      await page.locator("#start").click();
      await page.locator("#hud").waitFor({state:"visible"});
      assert.equal(await page.evaluate(async()=>{await document.fonts.ready;return [...document.fonts].some(f=>f.family==="Oswald"&&f.status==="loaded")}),true);
      await page.waitForFunction(()=>parseInt(document.querySelector("#distance").textContent,10)>0);
    }
    assert.deepEqual(errors,[],"uncaught browser errors");
    console.log((mobile?"Mobile":"Desktop")+" smoke: OK");
  }finally{await context.close()}
}

async function storageSmoke(browser){
  const context=await browser.newContext({locale:"en-US"});
  try{
    await context.addInitScript(()=>{
      localStorage.setItem("shashki.mvp.v1",JSON.stringify({coins:230,sound:false}));
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){if(window.failSave&&key==="shashki.mvp.v1")throw new Error("quota simulation");return set.call(this,key,value)};
    });
    const page=await context.newPage();await page.goto(base);
    await page.locator("#menu").waitFor({state:"visible"});
    await page.evaluate(()=>window.failSave=true);
    await page.locator("#buyPack").click();
    await page.waitForFunction(()=>document.querySelector("#garageToast").dataset.kind==="error"&&document.querySelector("#garageToast").classList.contains("visible"));
    await page.locator("#garageToast").waitFor({state:"visible"});
    assert.equal(await page.locator("#garageToast").getAttribute("data-kind"),"error");
    assert.equal(await page.locator("#toastMessage").textContent(),"Progress cannot be saved. Changes are temporary.");
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("shashki.mvp.v1")).coins),230);
    await page.locator("#start").click();await page.locator("#pauseBtn").click();
    assert.equal(await page.locator("#toastMessage").textContent(),"Progress cannot be saved. Changes are temporary.");
    assert.equal(await page.locator("#pauseNotice").textContent(),"Progress cannot be saved. Changes are temporary.");
    await page.locator("#bank").click();await page.locator("#result").waitFor({state:"visible"});
    assert.equal(await page.locator("#garageToast").isVisible(),true);
    assert.equal(await page.locator("#garageToast").getAttribute("data-kind"),"error");
    assert.equal(await page.locator("#resultNotice").textContent(),"Progress cannot be saved. Changes are temporary.");
    const earned=Number((await page.locator("#finalCoins").textContent()).match(/\d+/)[0]);
    await page.evaluate(()=>navigator.locks.request("shashki.mvp.v1",()=>true));
    await page.evaluate(()=>window.failSave=false);await page.locator("#home").click();
    await page.locator("#sound").check();
    await page.waitForFunction(expected=>JSON.parse(localStorage.getItem("shashki.mvp.v1")).coins===expected,130+earned);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("shashki.mvp.v1")).coins),130+earned);
    await page.locator("#garageToast").waitFor({state:"hidden"});
    await page.evaluate(()=>localStorage.setItem("shashki.mvp.v1",JSON.stringify({coins:777})));
    await page.locator("#sound").uncheck();
    await page.waitForFunction(()=>document.querySelector("#toastMessage").textContent==="Progress changed in another tab. Reload before saving.");
    assert.equal(await page.locator("#toastMessage").textContent(),"Progress changed in another tab. Reload before saving.");
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("shashki.mvp.v1")).coins),777);
  }finally{await context.close()}
}

async function concurrentSaveSmoke(browser){
  const context=await browser.newContext({locale:"en-US"});
  try{
    await context.addInitScript(()=>{if(!localStorage.getItem("shashki.mvp.v1"))localStorage.setItem("shashki.mvp.v1",JSON.stringify({coins:230,sound:false}))});
    const a=await context.newPage(),b=await context.newPage();
    await Promise.all([a.goto(base),b.goto(base)]);
    await Promise.all([a,b].map(page=>page.waitForFunction(()=>document.querySelector("#garageLabel")?.textContent.length>0)));
    await a.evaluate(()=>{window.heldLock=navigator.locks.request("shashki.mvp.v1",()=>new Promise(resolve=>window.releaseSaveLock=resolve))});
    await a.waitForFunction(()=>typeof window.releaseSaveLock==="function");
    await Promise.all([a.locator("#buyPack").click(),b.locator("#buyPack").click()]);
    assert.equal(await a.evaluate(()=>JSON.parse(localStorage.getItem("shashki.mvp.v1")).coins),230,"writes must wait for the exclusive lock");
    await a.evaluate(()=>window.releaseSaveLock());
    await Promise.all([a,b].map(page=>page.waitForFunction(()=>["success","warning"].includes(document.querySelector("#garageToast").dataset.kind)&&document.querySelector("#garageToast").classList.contains("visible"))));
    const kinds=await Promise.all([a,b].map(page=>page.locator("#garageToast").getAttribute("data-kind")));
    assert.deepEqual(kinds.sort(),["success","warning"]);
    const stored=await a.evaluate(()=>JSON.parse(localStorage.getItem("shashki.mvp.v1")));
    assert.equal(stored.coins,130);assert.equal(stored.pack,1);
    console.log("Concurrent save smoke: OK");
  }finally{await context.close()}
}

async function legacyMigrationSmoke(browser){
  const root=path.join(__dirname,"..");
  const legacy=fs.readFileSync(path.join(__dirname,"fixtures/sw-0.6.2.js"));
  const oldShell='<!doctype html><meta charset="utf-8"><p class="version">0.6.2</p><script>navigator.serviceWorker.register("./sw.js")</script>';
  const mime={".css":"text/css",".js":"application/javascript",".png":"image/png",".ttf":"font/ttf",".webmanifest":"application/manifest+json",".html":"text/html; charset=utf-8"};
  const assets=new Set(["race-ui.css","garage-ui.css","assets/oswald.ttf","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"]);
  let updated=false,failedUpdates=0;
  const server=http.createServer((request,response)=>{
    const name=new URL(request.url,"http://127.0.0.1").pathname.slice(1);
    response.setHeader("Cache-Control","no-store");
    if(name==="sw.js"){
      if(updated){failedUpdates++;response.writeHead(503,{"Content-Type":"text/plain"});response.end("Interrupted worker update");return}
      response.writeHead(200,{"Content-Type":"application/javascript"});response.end(legacy);return;
    }
    if(name===""||name==="index.html"){
      response.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
      response.end(updated?fs.readFileSync(path.join(root,"index.html")):oldShell);return;
    }
    if(assets.has(name)){response.writeHead(200,{"Content-Type":mime[path.extname(name)]});response.end(fs.readFileSync(path.join(root,name)));return}
    response.writeHead(404);response.end();
  });
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
  const origin="http://127.0.0.1:"+server.address().port+"/";
  const context=await browser.newContext({locale:"en-US",serviceWorkers:"allow"});
  try{
    await context.addInitScript(()=>{if(!localStorage.getItem("shashki.mvp.v1"))localStorage.setItem("shashki.mvp.v1",JSON.stringify({coins:230,sound:false}))});
    const page=await context.newPage(),errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    await page.goto(origin);
    await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==="activated");
    assert.equal(await page.locator(".version").textContent(),"0.6.2");
    updated=true;
    const online=await page.reload();
    assert.ok(online?.fromServiceWorker(),"legacy worker must fetch the new navigation");
    await page.waitForFunction(()=>document.querySelector("#garageLabel")?.textContent.length>0);
    assert.equal(await page.locator(".version").textContent(),"0.6.4");
    assert.equal(await page.locator("#wallet").textContent(),"230");
    await page.evaluate(async()=>{try{await (await navigator.serviceWorker.getRegistration()).update()}catch{}});
    assert.ok(failedUpdates>0,"new worker installation must be interrupted");
    const cached=await page.evaluate(async()=>({keys:await caches.keys(),version:(await (await (await caches.open("shashki-0.6.2")).match("./index.html")).text()).match(/<p class="version">([^<]+)/)?.[1]}));
    assert.deepEqual(cached.keys,["shashki-0.6.2"]);assert.equal(cached.version,"0.6.4");
    await context.setOffline(true);
    const offline=await page.reload();
    assert.ok(offline?.fromServiceWorker(),"offline navigation must use legacy worker cache");
    await page.waitForFunction(()=>document.querySelector("#garageLabel")?.textContent.length>0);
    assert.equal(await page.locator(".version").textContent(),"0.6.4");
    assert.equal(await page.locator("#wallet").textContent(),"230");
    assert.equal(await page.evaluate(async()=>{await document.fonts.ready;return [...document.fonts].some(f=>f.family==="Oswald"&&f.status==="loaded")}),true);
    await page.locator("#start").click();
    await page.waitForFunction(()=>parseInt(document.querySelector("#distance").textContent,10)>0);
    assert.deepEqual(errors,[]);
    console.log("Interrupted legacy PWA migration smoke: OK");
  }finally{await context.close();await new Promise(resolve=>server.close(resolve))}
}

(async()=>{
  fs.mkdirSync(screenshotDir,{recursive:true});
  const browser=await chromium.launch({headless:true});
  try{await smoke(browser,false);await smoke(browser,true);await storageSmoke(browser);await concurrentSaveSmoke(browser);await legacyMigrationSmoke(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
