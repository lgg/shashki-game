const ShashkiProgress = (() => {
  "use strict";
  const key="shashki.mvp.v1";
  const safeInt=value=>Number.isSafeInteger(value)&&value>=0?Math.min(value,1e9):0;
  const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
  function records(value){
    const result=Object.create(null);
    if(isRecord(value))for(const [name,score] of Object.entries(value)){
      if(Number.isSafeInteger(score)&&score>=0)result[name]=safeInt(score);
    }
    return result;
  }
  function open(getStorage,getLocks){
    let raw=null,readable=false,store={},problem=null;
    try{raw=getStorage().getItem(key);readable=true}
    catch(error){problem="unavailable";console.warn("SHASHKI: cannot read progress",error)}
    if(readable&&raw!==null){
      try{store=JSON.parse(raw);if(!isRecord(store))throw new TypeError("Invalid progress root")}
      catch(error){store={};problem="corrupt";console.warn("SHASHKI: invalid saved progress",error)}
    }
    async function save(value){
      if(!readable)return "unavailable";
      try{
        const locks=getLocks();
        if(!locks||typeof locks.request!=="function")return "unavailable";
        const next=JSON.stringify(value);
        // All participating tabs serialize the read/compare/write operation under the same origin lock.
        return await locks.request(key,{mode:"exclusive"},()=>{
          const storage=getStorage();
          if(storage.getItem(key)!==raw)return "conflict";
          storage.setItem(key,next);raw=next;return null;
        });
      }catch(error){console.warn("SHASHKI: cannot save progress",error);return "unavailable"}
    }
    if(!problem)try{if(typeof getLocks()?.request!=="function")problem="unavailable"}catch(error){problem="unavailable";console.warn("SHASHKI: cannot access save lock",error)}
    return {store,problem,save};
  }
  return {key,safeInt,records,open};
})();
