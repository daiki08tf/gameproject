/* v6.6 — chapter board; all writes are opt-in or won, targeted battles.
   Historical v6.1–6.5 collection masks remain the sole authorities for quests
   and event access. The new save root records only claims, choices and contracts. */
import { state } from '../state.js';
import { CHAPTERS, finalStageOf, trailView } from '../data/stages.js';
import { regionalCommissionRegion } from '../data/regionalCommissions.js';
import { regionalCompanionRegion, REGIONAL_VARIANT } from '../data/regionalCompanions.js';
import { regionalLootCount } from '../data/regionalLoot.js';
import { regionalForgeCount } from '../data/regionalForge.js';

const dict=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const increment=v=>Math.min(Number.MAX_SAFE_INTEGER,count(v)+1);
const resource=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
const bitCount=(mask,bits)=>bits.filter(bit=>mask&bit).length;
const currency={gold:'gold',manastone:'manastone',essence:'weaponEssence'};
const chapterFor=n=>CHAPTERS.find(ch=>ch.id==='ch'+n);
function read(data,n){return dict(dict(data.regionalCommissions)['ch'+n]);}
function write(data,n){
  const root=data.regionalCommissions=dict(data.regionalCommissions);
  const entry=root['ch'+n]=dict(root['ch'+n]);
  entry.claims=dict(entry.claims);entry.events=dict(entry.events);entry.completed=dict(entry.completed);
  return entry;
}
function grant(data,reward){
  // Fixed awards, like v6.4 milestones: no passive multiplier and no spend.
  for(const [key,field] of Object.entries(currency))if(reward[key])data[field]=resource(data[field])+reward[key];
  data.settlementMaterials={wood:0,ore:0,hide:0,veilstone:0,...dict(data.settlementMaterials)};
  for(const [key,amount] of Object.entries(reward.materials||{}))if(amount)data.settlementMaterials[key]=resource(data.settlementMaterials[key])+amount;
}
function eligibleContract(def,available,trail){
  if(!available||trail.clues<3)return false;
  return def.route!=='sanctum'||trail.sanctumUnlocked;
}
state.regionalCommissionStatus=function(n){
  const region=regionalCommissionRegion(n),chapter=region&&chapterFor(n);
  if(!chapter)return null;
  const data=this.data,entry=read(data,n),trail=trailView(chapter,finalStageOf(chapter),data);
  const available=chapter.stages.some(s=>/^\d+-\d+$/.test(s.id)&&data.stageProgress?.[s.id]?.cleared);
  const fauna=regionalCompanionRegion(n),known=id=>!!data.companionCodex?.[id];
  const events=region.events.map(event=>{
    const choice=event.choices.find(c=>c.id===entry.events?.[event.id])||null;
    return {...event,unlocked:available&&!!(trail.marks&event.bit),choice};
  });
  const values={
    observations:trail.entries.filter(Boolean).length,routes:bitCount(trail.marks,[1,2]),
    loot:regionalLootCount(trail.lootMask),forge:regionalForgeCount(trail.forgeMask),
    wild:fauna.wild.filter(s=>known(s.id)).length,hybrids:fauna.hybrids.filter(s=>known(s.id)).length,
    sanctum:trail.marks&4?1:0,events:events.filter(e=>e.choice).length,
  };
  const quests=region.quests.map(q=>{
    const goals=q.goals.map(g=>({...g,value:Math.min(g.target,values[g.key])}));
    const claimed=entry.claims?.[q.id]===true;
    return {...q,goals,claimed,canClaim:available&&!claimed&&goals.every(g=>g.value>=g.target)};
  });
  const activeDef=region.contracts.find(c=>c.id===entry.active?.id);
  const active=activeDef&&count(entry.active.serial)>0?{
    id:activeDef.id,serial:entry.active.serial,progress:Math.min(activeDef.target,count(entry.active.progress)),
  }:null;
  const contracts=region.contracts.map(c=>{
    const progress=active?.id===c.id?active.progress:0,accepted=active?.id===c.id;
    return {...c,unlocked:eligibleContract(c,available,trail),accepted,progress,
      canClaim:accepted&&progress>=c.target,completed:count(entry.completed?.[c.id])};
  });
  return {region,available,values,quests,contracts,events,active};
};
state.claimRegionalQuest=function(n,id){
  const q=this.regionalCommissionStatus(n)?.quests.find(x=>x.id===id);
  if(!q?.canClaim)return {ok:false,reason:q?.claimed?'claimed':'locked'};
  const entry=write(this.data,n);entry.claims[id]=true;grant(this.data,q.reward);this.save();
  return {ok:true,reward:q.reward};
};
state.resolveRegionalEvent=function(n,id,choiceId){
  const event=this.regionalCommissionStatus(n)?.events.find(x=>x.id===id);
  if(!event?.unlocked||event.choice)return {ok:false,reason:event?.choice?'resolved':'locked'};
  const choice=event.choices.find(c=>c.id===choiceId);
  if(!choice)return {ok:false,reason:'choice'};
  write(this.data,n).events[id]=choiceId;grant(this.data,choice.reward);this.save();
  return {ok:true,reward:choice.reward,outcome:choice.outcome};
};
state.acceptRegionalContract=function(n,id){
  const status=this.regionalCommissionStatus(n),def=status?.contracts.find(c=>c.id===id);
  if(!def?.unlocked||status.active)return {ok:false,reason:status?.active?'active':'locked'};
  const entry=write(this.data,n);
  // Serial validates that a battle was launched under this exact acceptance.
  entry.serial=increment(entry.serial);
  entry.active={id,serial:entry.serial,progress:0};this.save();
  return {ok:true};
};
state.cancelRegionalContract=function(n,id){
  const status=this.regionalCommissionStatus(n),def=status?.contracts.find(c=>c.id===id);
  // Don't discard an earned reward accidentally. It must be claimed first.
  if(!def?.accepted||def.canClaim)return {ok:false,reason:def?.canClaim?'ready':'inactive'};
  write(this.data,n).active=null;this.save();return {ok:true};
};
state.claimRegionalContract=function(n,id){
  const def=this.regionalCommissionStatus(n)?.contracts.find(c=>c.id===id);
  if(!def?.canClaim)return {ok:false,reason:'incomplete'};
  const entry=write(this.data,n);
  entry.active=null;entry.completed[id]=increment(entry.completed[id]);
  grant(this.data,def.reward);this.save();return {ok:true,reward:def.reward};
};
state.regionalContractTicket=function(n){
  const region=regionalCommissionRegion(n),a=read(this.data,n).active;
  return region?.contracts.some(c=>c.id===a?.id)&&count(a.serial)>0?{id:a.id,serial:a.serial}:null;
};
// Called only by the successful real battle pipeline, after the original trail
// outcome and loot. No rewards or observations are granted on defeat/retreat.
state.recordRegionalCommissionClear=function(n,path,variant,ticket,previousMarks){
  const status=this.regionalCommissionStatus(n);
  if(!status?.available)return [];
  const event=status.events.find(e=>e.id===path);
  if(!event?.unlocked)return [];
  const messages=[];
  if(!(previousMarks&event.bit)&&!event.choice)messages.push('探索イベント発見：'+event.title);
  const active=status.active,def=status.contracts.find(c=>c.id===active?.id);
  if(!def||def.canClaim||ticket?.id!==active.id||ticket.serial!==active.serial)return messages;
  if(def.silver?variant!==REGIONAL_VARIANT.id:def.route!==path)return messages;
  const next=Math.min(def.target,active.progress+1);
  write(this.data,n).active.progress=next;this.save();
  messages.push('討伐依頼：'+def.title+' '+next+'/'+def.target+(next===def.target?'（報告可能）':''));
  return messages;
};
