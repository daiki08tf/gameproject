/* v7.2 — explicit, optional branching story state. Persist only read episodes,
   chosen methods, final payout and collected memoir in world2.discoveries.
   No new save root or duplicate progress counters, no old unlock gates. */
import {state} from '../state.js';
import './regionalRumorRuntime.js';
import './rumorHearing.js';
import {REGIONAL_SAGAS,regionalSagaDef,regionalSagasForChapter,regionalSagaEpisode} from '../data/regionalSagas.js';
import {regionalRumorsForChapter} from '../data/regionalRumors.js';
const valid=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const num=v=>Number.isFinite(v)?Math.max(0,v):0;
const all=()=>valid(state.data.world2?.discoveries);
const record=s=>all()[s.recordId];
const heard=(rid,eid)=>!!state.data.world2?.rumorHeard?.[rid+'::'+eid];
const leadMet=req=>req.resolved?all()[req.recordId]?.reported===true:heard(req.recordId,'opening');
const done=s=>record(s)?.reported===true;
function edit(s){
 state.data.world2=valid(state.data.world2);const root=state.data.world2.discoveries=valid(state.data.world2.discoveries);
 return root[s.recordId]||=( {rumor:true,regionalSaga:true,rumorId:'saga_'+s.id,name:'広域伝承：'+s.title,category:s.genre,at:Date.now(),
  rumorState:'tracking',entries:[],choices:{},reported:false} );
}
function entries(r){return Array.isArray(r?.entries)?r.entries:[];}
function choices(r){return valid(r?.choices);}
function requirement(req){
 if(req.type==='lead'){
   const met=leadMet(req),local=regionalRumorsForChapter(req.chapter).find(d=>d.id===req.rumorId);
   const available=!!all()[req.recordId]||state.regionalRumorProgress(req.chapter).stages>=local.stage;
   return {...req,met,canHear:available&&!req.resolved&&!met};
 }
 const progress=state.regionalRumorProgress(req.chapter),current=Math.min(req.target,num(progress[req.key]));
 return {...req,met:current>=req.target,current,canHear:false};
}
state.regionalSagaOverview=function(chapter=null){
 const list=chapter===null?REGIONAL_SAGAS:regionalSagasForChapter(chapter);
 return list.map(s=>{const r=record(s),count=entries(r).length,available=leadMet(s.leads[0]);
   return {id:s.id,title:s.title,genre:s.genre,chapters:[...s.chapters],episodes:count,
     status:r?.memoir?'collected':r?.reported?'completed':count?'tracking':available?'available':'locked',available,
     complete:!!r?.reported,collected:!!r?.memoir};
 });
};
state.regionalSagaStatus=function(id){
 const s=regionalSagaDef(id);if(!s)return null;
 const r=record(s),history=entries(r).map(e=>({...e})),chosen={...choices(r)},index=history.length;
 const fork=s.forks.find(f=>f.index===index),forkKey=index===2?'first':'second',needChoice=!!fork&&!chosen[forkKey];
 const episode=needChoice?null:regionalSagaEpisode(s,index,chosen);
 const next=episode?{id:episode.id,index:episode.index,chapter:episode.chapter,title:index===5?'結末':episode.title,source:episode.source,requirement:requirement(episode.requirement)}:null;
 const outcome=r?.reported?s.conclusions.find(c=>c.id===chosen.first+chosen.second):null;
 // Unread text and unchosen findings/endings are deliberately absent.
 return {id:s.id,title:s.title,genre:s.genre,chapters:[...s.chapters],entries:history,choices:chosen,progress:index,
  complete:!!r?.reported,collected:!!r?.memoir,memoir:r?.memoir?{...r.memoir}:null,
  next,nextChoice:needChoice?{key:forkKey,question:fork.question,choices:fork.choices.map(b=>({id:b.id,name:b.name,goal:{...b.goal}}))}:null,
  canRead:!!next&&next.requirement.met&&(index!==6||!!r?.reported),
  outcome:outcome?{id:outcome.id,name:outcome.name,reward:outcome.reward}:null};
};
state.selectRegionalSagaChoice=function(id,key,choice){
 const status=this.regionalSagaStatus(id);
 if(!status?.nextChoice||status.nextChoice.key!==key||!status.nextChoice.choices.some(b=>b.id===choice))return {ok:false,reason:'locked'};
 const s=regionalSagaDef(id),r=edit(s);r.choices={...choices(r),[key]:choice};this.save();return {ok:true};
};
function grant(reward){
 const d=state.data;
 d.gold=num(d.gold)+reward.gold;d.weaponEssence=num(d.weaponEssence)+reward.essence;d.manastone=num(d.manastone)+reward.manastone;
 d.settlementMaterials={wood:0,ore:0,hide:0,veilstone:0,...valid(d.settlementMaterials)};
 for(const [k,v] of Object.entries(reward.materials))d.settlementMaterials[k]=num(d.settlementMaterials[k])+v;
}
state.readRegionalSagaEpisode=function(id,episodeId){
 const status=this.regionalSagaStatus(id);
 if(!status?.canRead||status.next.id!==episodeId)return {ok:false,reason:'locked'};
 const s=regionalSagaDef(id),r=edit(s),episode=regionalSagaEpisode(s,status.progress,choices(r));
 if(!episode)return {ok:false,reason:'locked'};
 const entry={id:episode.id,order:episode.index+1,chapter:episode.chapter,title:episode.title,source:episode.source,text:episode.text,type:episode.index===5?'ending':episode.index===6?'epilogue':'saga',at:Date.now()};
 r.entries=[...entries(r),entry];r.hint=entry.text;r.source=entry.source;
 let reward=null,memoir=null;
 if(episode.index===5){
   const end=s.conclusions.find(e=>e.id===r.choices.first+r.choices.second);
   if(!r.reported){r.reported=true;r.rumorState='resolved';r.resolvedAt=Date.now();reward=end.reward;grant(reward);}
 }
 if(episode.index===6&&!r.memoir){memoir={...s.memoir,story:s.title,text:entry.text,ending:r.choices.first+r.choices.second,at:Date.now()};r.memoir=memoir;}
 // Hearing records and all grant/choice/collection flags are saved together.
 if(!this.hearRumorEntry(s.recordId,entry.id))this.save();
 return {ok:true,entry:{...entry},reward,memoir};
};
state.regionalSagaLoreCollection=function(){
 return REGIONAL_SAGAS.map(s=>record(s)?.memoir).filter(Boolean).map(m=>({...m}));
};
state.regionalSagaLinks=function(n,rumorId){return regionalSagasForChapter(n).filter(s=>s.leads.some(l=>l.chapter===n&&l.rumorId===rumorId)).map(s=>({id:s.id,title:s.title,origin:s.chapters[0],complete:done(s)}));};
state.regionalSagaResolvedCount=function(n){return regionalSagasForChapter(n).filter(done).length;};
