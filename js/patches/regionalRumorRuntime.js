/* v7.1 — optional inquiries. Canonical records/heard map are shared with the
   original notebook. Historical achievements count; no old route is gated. */
import {state} from '../state.js';
import './regionalCommissionRuntime.js';
import {CHAPTERS,finalStageOf,trailView} from '../data/stages.js';
import {regionalRumorsForChapter} from '../data/regionalRumors.js';
import {regionalChallengesForChapter} from '../data/regionalChallenges.js';
import {regionalDevelopmentRegion} from '../data/regionalDevelopment.js';
const mainChapters=CHAPTERS.filter(ch=>/^ch\d+$/.test(ch.id));
const chapters=new Map(mainChapters.map(ch=>[ch.num,ch]));
const normal=new Map(mainChapters.map(ch=>[ch.num,ch.stages.filter(s=>/^\d+-\d+$/.test(s.id))]));
const num=v=>Number.isFinite(v)?Math.max(0,v):0;
const chapterClears=(n,d)=>(normal.get(n)||[]).filter(s=>d.stageProgress?.[s.id]?.cleared).length;
const defs=n=>regionalRumorsForChapter(n);
function records(){state.data.world2??={};return state.data.world2.discoveries??={};}
function read(n){
 const d=state.data,ch=chapters.get(n),stages=chapterClears(n,d);
 if(!ch||!stages)return {stages};
 const q=state.regionalCommissionStatus(n),trail=trailView(ch,finalStageOf(ch),d),meta=d.settlementBuildings?.__settlement3,key='ch'+n;
 const exp=meta?.regionalExpeditions?.regions?.[key],ind=meta?.production?.regionalIndustry?.regions?.[key],projects=meta?.regionalDevelopment?.regions?.[key]?.projects;
 let rank=0;for(const p of regionalDevelopmentRegion(n).projects){if(projects?.[p.id]!==true)break;rank++;}
 const challenges=regionalChallengesForChapter(n);
 const done=kind=>Number(num(d.regionalChallengeRecords?.[challenges.find(x=>x.kind===kind)?.id]?.clears)>0);
 return {stages,...q.values,brook:Number(!!(trail.marks&1)),ridge:Number(!!(trail.marks&2)),refinery:Number(num(ind?.levels?.refinery)>0),
   gather:Number(num(exp?.completed?.gather)>0),secured:Number(exp?.secured===true),
   delivery:Number(['supply','works','specialty','network'].some(k=>num(ind?.delivered?.[k])>0)),
   rank,quest:q.quests.filter(x=>x.claimed).length,warden:done('warden'),vault:done('vault')};
}
state.regionalRumorProgress=function(n){return read(n);};
function heard(rec,id){return !!state.isRumorEntryHeard?.(rec.id,id);}
function eligible(goal,p){return num(p[goal.key])>=goal.target;}
function reconcile(def,p){
 const all=records();let raw=all[def.recordId];
 if(!raw&&p.stages<def.stage)return null;
 if(!raw)raw=all[def.recordId]={rumor:true,regionalRumor:true,regionalChapter:def.chapter,rumorId:'regional_ch'+def.chapter+'_'+def.id,name:def.name,category:def.category,reliability:def.reliability,at:Date.now(),entries:[],rumorState:'unresolved'};
 const rec={id:def.recordId,...raw};
 const selected=def.branches.find(b=>b.id===raw.branch);
 const lines=[def.shared[0]];
 if(p.stages>=def.stage||raw.entries.some(e=>e.id==='witness_a'))lines.push(def.shared[1]);
 if(p.stages>=Math.min(def.stage+1,(normal.get(def.chapter)||[]).length)||num(p.observations)>=1||raw.entries.some(e=>e.id==='witness_b'))lines.push(def.shared[2]);
 if(selected){
   lines.push(selected.entries[0]);
   if(eligible(selected.goal,p)||raw.entries.some(e=>e.id===selected.entries[1].id)||raw.reported)lines.push(selected.entries[1]);
   if(raw.reported)lines.push(selected.entries[2]);
 }
 // Existing heard timestamps and already discovered testimony survive reload.
 const old=new Map(raw.entries.map(x=>[x.id,x]));
 raw.entries=lines.map(e=>old.get(e.id)||{...e,at:Date.now()});
 const latest=raw.entries.filter(e=>heard(rec,e.id)).at(-1);
 raw.hint=latest?.text||'まだ聞いていない話。地域の噂ノートで聞き込もう。';raw.source=latest?.source||'地域の伝聞';
 raw.rumorState=raw.reported?'resolved':selected||raw.entries.some(e=>heard(rec,e.id))?'tracking':'unresolved';
 return {id:def.recordId,...raw};
}
state.syncRegionalRumors=function(n=null){
 if(n!==null){const p=read(n);return defs(n).map(d=>reconcile(d,p)).filter(Boolean);}
 // Regions not entered have no rumor records and are not scanned deeply.
 const all=[];for(let i=1;i<=48;i++)if(chapterClears(i,this.data))all.push(...this.syncRegionalRumors(i));
 return all;
};
state.regionalRumorResolvedCount=function(n){
 const all=this.data.world2?.discoveries||{};
 return defs(n).filter(d=>all[d.recordId]?.reported===true).length;
};
state.regionalRumorOverview=function(){
 const all=this.data.world2?.discoveries||{};
 return Array.from({length:48},(_,i)=>{
   const n=i+1,p=chapterClears(n,this.data),list=defs(n);
   return {chapter:n,available:p>0,unlocked:list.filter(d=>p>=d.stage||all[d.recordId]).length,resolved:this.regionalRumorResolvedCount(n),total:list.length};
 });
};
state.regionalRumorStatus=function(n){
 const p=read(n);
 return defs(n).map(def=>{
   const record=reconcile(def,p),chosen=def.branches.find(b=>b.id===record?.branch);
   const canChoose=!!record&&!chosen&&def.shared.every(e=>record.entries.some(x=>x.id===e.id)&&heard(record,e.id));
   const entries=(record?.entries||[]).map(e=>({...e,heard:heard(record,e.id)}));
   return {id:def.id,recordId:def.recordId,name:def.name,category:def.category,reliability:def.reliability,stage:def.stage,unlocked:!!record,
     state:record?.rumorState||'locked',entries,chosen:chosen?.id||null,canChoose,reported:!!record?.reported,
     branches:def.branches.map(b=>({id:b.id,name:b.name,goal:b.goal,reward:b.reward,met:eligible(b.goal,p)})),
     canReport:!!chosen&&!record.reported&&eligible(chosen.goal,p)&&chosen.entries.slice(0,2).every(e=>entries.some(x=>x.id===e.id&&x.heard))};
 });
};
state.hearRegionalRumorEntry=function(n,id,entryId){
 const r=this.regionalRumorStatus(n).find(r=>r.id===id);
 if(!r?.entries.some(e=>e.id===entryId))return {ok:false,reason:'locked'};
 const fresh=this.hearRumorEntry(r.recordId,entryId);
 this.syncRegionalRumors(n);
 return {ok:fresh};
};
state.selectRegionalRumorBranch=function(n,id,branchId){
 const r=this.regionalRumorStatus(n).find(r=>r.id===id);
 if(!r?.canChoose||!r.branches.some(b=>b.id===branchId))return {ok:false,reason:'locked'};
 records()[r.recordId].branch=branchId;this.syncRegionalRumors(n);this.save();
 return {ok:true};
};
state.reportRegionalRumor=function(n,id){
 const r=this.regionalRumorStatus(n).find(r=>r.id===id);
 if(!r?.canReport)return {ok:false,reason:r?.reported?'reported':'locked'};
 const selected=r.branches.find(b=>b.id===r.chosen),reward=selected.reward,d=this.data,raw=records()[r.recordId];
 raw.reported=true;raw.resolvedAt=Date.now();
 d.gold=num(d.gold)+reward.gold;d.weaponEssence=num(d.weaponEssence)+reward.essence;
 d.settlementMaterials={wood:0,ore:0,hide:0,veilstone:0,...d.settlementMaterials};
 for(const [k,v] of Object.entries(reward.materials))d.settlementMaterials[k]=num(d.settlementMaterials[k])+v;
 this.syncRegionalRumors(n);
 // Reporting is the final conversation, and saves the reward and done flag
 // together with the hearing mark. No repeat rewards.
 const ending=records()[r.recordId].entries.at(-1);
 this.hearRumorEntry(r.recordId,ending.id);this.syncRegionalRumors(n);this.save();
 return {ok:true,reward,ending:ending.text};
};
