// Node only: isolated storage and minimal DOM for main.js. No browser layout assertions.
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  _m: new Map(),
  getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
  setItem(k, v) { this._m.set(k, String(v)); },
  removeItem(k) { this._m.delete(k); },
}});
const fakeEl = () => ({ appendChild(){}, insertBefore(){}, addEventListener(){}, removeEventListener(){}, classList:{add(){},remove(){},toggle(){},contains:()=>false}, style:{}, dataset:{}, setAttribute(){}, removeAttribute(){}, innerHTML:'', textContent:'', querySelector:()=>null, querySelectorAll:()=>[], remove(){}, closest:()=>null, append(){}, prepend(){} });
globalThis.document = { getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[], createElement:fakeEl, createTextNode:()=>({}), addEventListener(){}, body:fakeEl(), head:fakeEl(), documentElement:fakeEl() };
globalThis.window = { addEventListener(){}, dispatchEvent(){}, location:{href:''} };
globalThis.MutationObserver = class { observe(){} disconnect(){} takeRecords(){return[]} };
globalThis.requestAnimationFrame = () => 0;

const els=new Map();
const html=(await import("node:fs")).readFileSync(new URL('../index.html',import.meta.url),"utf8");document.getElementById=id=>{if(!id.endsWith("Btn")&&!html.includes('id="'+id+'"'))return null;if(!els.has(id))els.set(id,{...fakeEl(),id,querySelector(q){return q===".subbar"?fakeEl():null},cloneNode(){return this},replaceWith(){},after(){},before(){},replaceChildren(){},children:[],childNodes:[],getAttribute(){return null},getBoundingClientRect(){return {width:375,height:667}}});return els.get(id)};
window.localStorage=localStorage;
window.document=document;
window.requestAnimationFrame=requestAnimationFrame;
globalThis.CustomEvent ??= class {};
let seed=Number(process.env.SEED||1); Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296); Date.now=()=>1798300000000;
await import('../js/main.js');
const {state}=await import('../js/state.js');
const {CHAPTERS}=await import('../js/data/stages.js');
const {BattleEngine}=await import('../js/battleEngine.js');
const {chooseCommand}=await import('../js/screens/autoPlay.js');
const {session,handleGear}=await import('../js/screens/autoRewards.js');
const chapters=CHAPTERS.filter(c=>/^ch\d+$/.test(c.id));
state.save=()=>{};
// Synthetic comparisons on the same warrior save. Does not unlock jobs in real saves.
const fs=await import('node:fs');
if(process.env.COMPARE){
 const {allJobs}=await import('../js/data/jobsPhase8.js');
 for(const stage of (process.env.STAGES||'5-5,25-8,48-8').split(',')){
  const snapshot=fs.readFileSync(process.env.COMPARE+'/'+stage,'utf8');
  const ids=process.env.JOBS?.split(',');
  const jobs=allJobs().filter(j=>!ids||ids.includes(j.id));
  if(!jobs.length)throw Error('Unknown JOBS');
  for(const job of jobs){
   for(const party of (process.env.PARTIES||'starter').split(',')){
    for(let n=1;n<=Number(process.env.TRIALS||1);n++){
     state.data=JSON.parse(snapshot);
     state.data.jobs[job.id]={...state.data.jobs.warrior};
     state.data.currentJobId=job.id;
     if(process.env.REEQUIP==="1")state.autoEquipBest();
     const first=state.data.companionParty[0];
     const level=state.data.companionInstances[first].level;
     seed=87;
     if(party==='solo')state.data.companionParty=[null,null,null];
     if(party==='parents'||party==='bred'){
       const second=state.createCompanion('goblin',{level,rarity:'normal',nature:'balanced'});
       const third=state.createCompanion('slime',{level,rarity:'normal',nature:'balanced'});
       const child=state.breedCompanions(first,second,()=>0.25);
       if(!child.ok)throw Error(child.reason);
       state.data.companionInstances[child.childId].level=level;
       state.data.companionParty=[first,second,party==='bred'?child.childId:third];
     }
     seed=n;
     const e=new BattleEngine(stage);
     let allyDamage=0, allyHits=0, bossRounds=0, bossHp=0, bossAtk=0;
     for(let i=0;i<500&&!e.over;i++){
       if(!e.aliveEnemies.length)e.beginNextEncounter();
       const boss=e.aliveEnemies.find(x=>x.boss);
       if(boss){bossRounds++;bossHp=boss.maxHp;bossAtk=boss.atk;}
       const out=e.advanceTurn(chooseCommand(e,null,'balanced'));
       for(const {result} of out.events||[]){
         if(!result?.companion)continue;
         for(const hit of result.targets||[]){
           if(hit.damage>0){allyDamage+=hit.damage;allyHits++;}
         }
       }
     }
     console.log(JSON.stringify([stage,job.name,party,n,e.finalResult?.cleared??null,e.round,e.player.atk,e.player.mag,allyDamage,allyHits,bossRounds,bossHp,bossAtk,e.player.maxHp,Math.round(e.player.hp),level]));
    }
   }
  }
 }
 process.exit();
}
const keys=['wood','ore','hide','veilstone'];
const stock=()=>keys.map(k=>state.data.settlementMaterials[k]);
const vector=()=>keys.map(()=>0);
const income=vector(),spent=vector(),error=vector();
const levels=()=>[...state.settlementBuildings.map(b=>state.settlementLevel(b.id)),...state.ranchFacilities.map(b=>state.ranchFacilityLevel(b.id))];
const tradeIn=vector(),tradeOut=vector();
function fund(id,tier){
 if(!state.pinConstruction(id,tier))throw Error('invalid construction target');
 for(const key of keys){
   for(let n=0;n<3;n++){
     const offers=state.projectTrades().filter(t=>t.to===key).sort((a,b)=>b.max-a.max);
     if(!offers.length)break;
     const t=offers[0],before=stock();
     if(!state.exchangeForProject(t,t.max))throw Error('invalid project trade');
     stock().forEach((qty,i)=>{
       const give=keys[i]===t.from?t.max*t.rate:0,get=keys[i]===t.to?t.max:0;
       if(qty!==before[i]+get-give||qty<0)throw Error('exchange ledger');
       tradeOut[i]+=give;tradeIn[i]+=get;
     });
   }
 }
}
function build(){
 // One tier at a time, prioritise the ranch.
 for(let tier=1;tier<=20;tier++){
   for(const id of ['hall','ranch',...state.ranchFacilities.map(f=>f.id),'inn','market','watch']){
     const facility=state.ranchFacilities.some(f=>f.id===id);
     if(facility&&tier>5)continue;
     if((facility?state.ranchFacilityLevel(id):state.settlementLevel(id))>=tier)continue;
     if(process.env.PROJECTS==='1')fund(id,tier);
     const before=stock();
     const check=facility?state.canUpgradeRanchFacility(id):state.canUpgradeSettlement(id);
     if(!check.ok)return;
     const result=facility?state.upgradeRanchFacility(id):state.upgradeSettlement(id);
     if(!result.ok)throw Error(id);
     stock().forEach((v,i)=>{
       const cost=check.cost[keys[i]]||0;
       if(before[i]-v!==cost||v<0)throw Error(id);
       spent[i]+=cost;
     });
   }
 }
}
function fight(s){
 if(process.env.SNAPSHOTS && s.boss && !state.isStageCleared(s.id)){
   fs.mkdirSync(process.env.SNAPSHOTS,{recursive:true});
   const path=process.env.SNAPSHOTS+"/"+s.id;
   if(!fs.existsSync(path))fs.writeFileSync(path,JSON.stringify(state.data),{flag:"wx"});
 }
 const before=stock();
 const seq=state.data.nextInstanceSeq;
 const e=new BattleEngine(s.id);
 for(let i=0;i<500&&!e.over;i++){
   if(!e.aliveEnemies.length)e.beginNextEncounter();
   e.advanceTurn(chooseCommand(e,null,'balanced'));
 }
 const r=e.finalResult;
 if(!r)throw Error('timeout '+s.id);
 handleGear(session(),r,seq,true,false);
 if(process.env.LOG)console.log(s.id,s.recLevel,state.currentLevel,r.cleared,e.player.maxHp,e.player.atk,e.enemies[0]?.maxHp,e.enemies[0]?.atk,r.expGained);
 stock().forEach((v,i)=>{
   income[i]+=v-before[i];
   error[i]+=Math.abs(v-before[i]-(r.settlementMaterials?.[keys[i]]||0));
 });
 if(!process.env.NO_BUILD)build();
 return r.cleared;
}
if(chapters.length!==48)throw Error("chapter count");
// Optional normal-play route, e.g. PROMOTE=paladin CHAPTER_LIMIT=6.
const {CAREERS}=await import('../js/data/jobsPhase8.js');
const target=process.env.PROMOTE;
const path=CAREERS.find(row=>row.slice(1).includes(target));
if(target&&(!path||!state.changeJob(path[0]).ok))throw Error('Invalid promotion');
const limit=Number(process.env.CHAPTER_LIMIT||48);
if(!Number.isInteger(limit)||limit<1||limit>48)throw Error('Invalid chapter limit');
const done=[];
for(const c of chapters.slice(0,limit)){
 let farm=0,loss=0;
 for(const s of c.stages.filter(s=>!s.branch)){
   if(target&&state.currentJobId!==target&&state.canSwitchTo(target)){
     if(!state.changeJob(target).ok)throw Error('Promotion failed');
     console.log('PROMOTED',target,s.id);
   }
   let attempt=0;
   while(!fight(s)){
     loss++;
     if(++attempt>10||!done.length){console.log('STOP',s.id,state.currentLevel,s.recLevel);process.exit(1)}
     let k=done.length-1;
     for(let j=0;j<3&&k>=0;j++){farm++;if(!fight(done[k]))k--}
   }
   done.push(s)
 }
 console.log(JSON.stringify({chapter:c.id,job:state.currentJobId,done:done.length,lv:state.currentLevel,character:state.characterLevel,loss,farm,income,spent,stock:stock(),error,levels:levels(),tradeIn,tradeOut}));
}
if((limit===48&&done.length!==339) || error.some(Boolean) || stock().some((v,i)=>v!==income[i]+tradeIn[i]-spent[i]-tradeOut[i]))throw Error("campaign ledger");
process.exit();
