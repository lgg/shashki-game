const assert=require("node:assert/strict");
const fs=require("node:fs");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const base=process.env.GAME_URL||"http://127.0.0.1:4173/";
const screenshotDir="test-artifacts";

async function smoke(browser,mobile){
  const context=await browser.newContext(mobile?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:"allow"}:{viewport:{width:1280,height:900},serviceWorkers:"allow"});
  const errors=[];
  try{
    await context.addInitScript(({mobile})=>{
      if(!localStorage.getItem("shashki.mvp.v1"))localStorage.setItem("shashki.mvp.v1",JSON.stringify({car:"sedan",lanes:12,dev:true,difficulty:"hard",controls:mobile?"swipe":"buttons",sound:false}));
    },{mobile});
    const page=await context.newPage();
    page.on("pageerror",error=>errors.push(String(error)));
    await page.goto(base+"?perf=1");
    await page.locator("#menu").waitFor({state:"visible"});
    await page.waitForFunction(()=>document.querySelector("#garageLabel").textContent.length>0);
    const previews=new Set();
    for(let i=0;i<11;i++){
      previews.add(await page.locator("#preview").evaluate(c=>c.toDataURL()));
      await page.locator("#nextCar").click();
    }
    assert.equal(previews.size,11,"each garage vehicle must render a distinct preview");
    await page.screenshot({path:screenshotDir+"/"+(mobile?"mobile":"desktop")+"-garage.png"});
    await page.locator("#start").click();
    await page.locator("#hud").waitFor({state:"visible"});
    assert.equal(await page.locator("#hp").textContent(),"♥♥♥");
    await page.locator("#shield").click();
    await page.locator("#nitro").click();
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
    await page.locator("#pauseBtn").click();
    await page.locator("#pause").waitFor({state:"visible"});
    const distance=await page.locator("#distance").textContent();
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#distance").textContent(),distance);
    await page.locator("#resume").click();
    await page.locator("#pauseBtn").click();
    await page.locator("#bank").click();
    await page.locator("#result").waitFor({state:"visible"});
    await page.locator("#home").click();
    await page.locator("#menu").waitFor({state:"visible"});
    await page.locator("#controlSwipe").click();
    assert.equal(await page.locator("#controlSwipe").getAttribute("aria-pressed"),"true");
    if(!mobile)await page.locator("#controlButtons").click();
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("shashki.mvp.v1")));
    assert.equal(stored.controls,mobile?"swipe":"buttons");
    assert.ok(Object.keys(stored.records).some(k=>k.startsWith("v4:")));
    if(mobile){
      await context.setOffline(true);
      await page.reload({waitUntil:"load"});
      await page.locator("#menu").waitFor({state:"visible"});
      await page.locator("#start").click();
      await page.locator("#hud").waitFor({state:"visible"});
      await page.waitForFunction(()=>parseInt(document.querySelector("#distance").textContent,10)>0);
    }
    assert.deepEqual(errors,[],"uncaught browser errors");
    console.log((mobile?"Mobile":"Desktop")+" smoke: OK");
  }finally{await context.close()}
}

(async()=>{
  fs.mkdirSync(screenshotDir,{recursive:true});
  const browser=await chromium.launch({headless:true});
  try{await smoke(browser,false);await smoke(browser,true)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
