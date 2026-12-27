/* v7.0 — local development rank and services. Only explicit project/claim/
   service records are persisted. Reputation always reads existing authorities. */
import {state} from '../state.js';
import {CHAPTERS,finalStageOf,trailView} from '../data/stages.js';
import {regionalChallengesForChapter} from '../data/regionalChallenges.js';
import {REGIONAL_DEVELOPMENT_REGIONS,REGIONAL_DEVELOPMENT_RANKS,regionalDevelopmentRegion} from '../data/regionalDevelopment.js';

const dict=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const num=v=>Number.isFinite(v)?Math.max(0,v):0;
const cap=(v,n)=>Math.min(count(v),n);
const key=n=>'ch'+n;
const fields={gold:'gold',essence:'weaponEssence',manastone:'manastone'};
const copy=v=>JSON.parse(JSON.stringify(v));
function readMeta(){return dict(state.data.settlementBuildings?.__settlement3);}
function read(n){return dict(dict(readMeta().regionalDevelopment?.regions)[key(n)]);}
function edit(n){
  const buildings=state.data.settlementBuildings=dict(state.data.settlementBuildings);
  const meta=buildings.__settlement3=dict(buildings.__settlement3);
  const dev=meta.regionalDevelopment=dict(meta.regionalDevelopment);dev.regions=dict(dev.regions);
  const r=dev.regions[key(n)]=read(n);r.projects=dict(r.projects);r.claimed=dict(r.claimed);r.services=dict(r.services);
  return r;
}
function rank(n){
  const r=regionalDevelopmentRegion(n);if(!r)return 0;
  let level=0;for(const p of r.projects){if(read(n).projects?.[p.id]!==true)break;level++;}
  return level;
}
function canPay(b={}){
  return Object.entries(fields).every(([k,f])=>num(state.data[f])>=(b[k]||0))&&
    Object.entries(b.materials||{}).every(([k,v])=>num(state.data.settlementMaterials?.[k])>=v)&&
    Object.entries(b.goods||{}).every(([k,v])=>num(readMeta().production?.goods?.[k])>=v);
}
function change(b,sign){
  for(const [k,f] of Object.entries(fields))if(b[k])state.data[f]=num(state.data[f])+sign*b[k];
  if(Object.keys(b.materials||{}).length){
    state.data.settlementMaterials={wood:0,ore:0,hide:0,veilstone:0,...dict(state.data.settlementMaterials)};
    for(const [k,v] of Object.entries(b.materials))state.data.settlementMaterials[k]=num(state.data.settlementMaterials[k])+sign*v;
  }
  if(Object.keys(b.goods||{}).length){
    const meta=readMeta(),production=meta.production=dict(meta.production);production.goods=dict(production.goods);
    for(const [k,v] of Object.entries(b.goods))production.goods[k]=num(production.goods[k])+sign*v;
  }
}
function progress(n){
  const ch=CHAPTERS.find(c=>c.id===key(n)),trail=trailView(ch,finalStageOf(ch),state.data);
  const normalStages=ch.stages.filter(s=>/^\d+-\d+$/.test(s.id));
  const stages=normalStages.filter(s=>state.data.stageProgress?.[s.id]?.cleared).length;
  const q=state.regionalCommissionStatus(n),exp=state.regionalExpeditionStatus(n),industry=state.regionalIndustryStatus(n),orders=state.regionalIndustryContracts(n);
  const v=q.values,challenge=regionalChallengesForChapter(n).filter(d=>count(state.data.regionalChallengeRecords?.[d.id]?.clears)>0).length;
  const expedition=exp.missions.reduce((a,m)=>a+cap(m.completed,2),0),trades=exp.offers.reduce((a,o)=>a+cap(o.purchased,1),0);
  const lv=industry.facilities.reduce((a,f)=>a+f.level,0),delivery=orders.filter(o=>o.sold>0).length;
  const categories=[
    {id:'exploration',label:'本編・探索',points:cap(stages,8)*2+Number(trail.bossCleared)*6+v.routes*4+v.sanctum*6+v.observations,max:Math.min(8,normalStages.length)*2+26},
    {id:'commission',label:'地域依頼・探索事件',points:q.quests.filter(x=>x.claimed).length*3+v.events*2+Math.min(3,q.contracts.reduce((a,c)=>a+cap(c.completed,3),0))*2,max:30},
    {id:'collection',label:'装備・鍛冶・仲間収集',points:v.loot*2+v.forge*3+v.wild*2+v.hybrids*3,max:33},
    {id:'challenge',label:'地域強敵',points:challenge*6,max:18},
    {id:'expedition',label:'遠征・交易',points:expedition*2+Number(exp.secured)*5+trades,max:20},
    {id:'industry',label:'地域産業・出荷',points:lv*2+delivery*2,max:26},
    {id:'rumor',label:'地域の噂の解決',points:(state.regionalRumorResolvedCount?.(n)||0)*2,max:16},
    {id:'saga',label:'広域伝承の完結',points:(state.regionalSagaResolvedCount?.(n)||0)*2,max:6},
  ];
  const level=id=>industry.facilities.find(f=>f.id===id)?.level||0;
  const conditions={
    routes:(trail.marks&3)===3,route:exp.secured,industry:level('refinery')>0&&level('workshop')>0,
    sanctum:trail.bossCleared&&(trail.marks&7)===7,challenge:challenge>0,atelier:level('atelier')>0,delivery:delivery>0,
  };
  const credits={stages,observations:v.observations,gatherTrade:exp.offers.find(o=>o.id==='gather')?.purchased||0,works:orders.find(o=>o.id==='works')?.sold||0,network:orders.find(o=>o.id==='network')?.sold||0};
  return {available:stages>0,categories,reputation:categories.reduce((a,r)=>a+r.points,0),maxReputation:categories.reduce((a,r)=>a+r.max,0),conditions,credits};
}
export const REGIONAL_DEVELOPMENT_CONDITIONS=Object.freeze({
  routes:'浅瀬・険路制覇',route:'地域交易路の安全化',industry:'精製所・部材加工房の建設',
  sanctum:'章ボス・秘境制覇',challenge:'地域強敵・封蔵迷宮・隠しボスのいずれか制覇',
  atelier:'特産品工房の建設',delivery:'地域産業の出荷契約1件以上達成',
});
state.regionalDevelopmentSummary=function(){
  const regions=REGIONAL_DEVELOPMENT_REGIONS.map(r=>({chapter:r.chapter,theme:r.theme,rank:rank(r.chapter)}));
  return {regions,developed:regions.filter(r=>r.rank>0).length,completed:regions.filter(r=>r.rank===5).length,totalProjects:regions.reduce((a,r)=>a+r.rank,0)};
};
state.regionalDevelopmentStatus=function(n){
  const region=regionalDevelopmentRegion(n);if(!region)return null;
  const p=progress(n),r=read(n),level=rank(n),hall=this.settlementLevel('hall');
  const projects=region.projects.map(project=>{
    const completed=project.rank<=level,requirements=project.need.map(id=>({id,label:REGIONAL_DEVELOPMENT_CONDITIONS[id],met:!!p.conditions[id]}));
    const unlocked=p.available&&project.rank===level+1&&hall>=project.hall&&p.reputation>=project.reputation&&requirements.every(x=>x.met);
    return {...project,completed,requirements,unlocked,affordable:canPay(project.cost),canComplete:!completed&&unlocked&&canPay(project.cost)};
  });
  const rewards=region.rewards.map(rw=>({...rw,claimed:r.claimed?.[rw.id]===true,canClaim:level>=rw.rank&&r.claimed?.[rw.id]!==true}));
  const residents=region.residents.map(person=>({...person,joined:level>=person.rank}));
  const services=region.services.map(s=>{
    const purchased=count(r.services?.[s.id]),credits=Math.max(0,count(p.credits[s.credit])-purchased),unlocked=level>=s.rank;
    return {...s,purchased,credits,unlocked,canUse:unlocked&&credits>0&&canPay(s.cost)};
  });
  return {region,...p,rank:level,rankName:REGIONAL_DEVELOPMENT_RANKS[level],hall,projects,rewards,residents,services};
};
state.completeRegionalDevelopmentProject=function(n,id){
  const p=this.regionalDevelopmentStatus(n)?.projects.find(x=>x.id===id);
  if(!p?.canComplete)return {ok:false,reason:p?.completed?'completed':p?.unlocked?'cost':'locked'};
  const r=edit(n);change(p.cost,-1);r.projects[id]=true;this.save();return{ok:true,rank:p.rank,facility:p.facility};
};
state.claimRegionalDevelopmentReward=function(n,id){
  const q=this.regionalDevelopmentStatus(n)?.rewards.find(x=>x.id===id);
  if(!q?.canClaim)return {ok:false,reason:q?.claimed?'claimed':'locked'};
  const r=edit(n),before=q.itemId?(this.data.inventory[q.itemId]||0):0;
  r.claimed[id]=true;change(q.grant,1);
  // All civic gear is fixed Unique armor, awarded by the existing item API.
  try{
    if(q.itemId){
      this.addItem(q.itemId,1);
      if(this.data.inventory[q.itemId]!==before+1)throw new Error('Civic gear grant failed');
    }
  }catch(err){
    change(q.grant,-1);delete r.claimed[id];
    if(before)this.data.inventory[q.itemId]=before;else delete this.data.inventory[q.itemId];
    this.save();return {ok:false,reason:'grant'};
  }
  this.save();return {ok:true,grant:copy(q.grant),itemId:q.itemId};
};
state.useRegionalDevelopmentService=function(n,id){
  const q=this.regionalDevelopmentStatus(n)?.services.find(x=>x.id===id);
  if(!q?.canUse)return {ok:false,reason:!q?.unlocked?'locked':!q.credits?'credit':'cost'};
  const r=edit(n);change(q.cost,-1);change(q.reward,1);r.services[id]=count(r.services[id])+1;this.save();return {ok:true,reward:copy(q.reward)};
};
