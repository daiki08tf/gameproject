import { state } from '../state.js';
import { BattleEngine } from '../battleEngine.js';
import { SETTLEMENT_BUILDINGS,SETTLEMENT_RESIDENTS,settlementBuilding,settlementCost,settlementEffectiveLevels,settlementEraAtMilestone,settlementReachedEras,settlementMaterialYield,settlementResidentEligible } from '../data/settlement.js';
import { chainMethod } from './patchUtils.js';
const META_KEY='__settlement3';
function residentContext(){const codex=Object.values(state.data.monsterCodex||{}),progress=Object.values(state.data.stageProgress||{});return{hall:Math.max(0,Math.floor(state.data.settlementBuildings?.hall||0)),buildings:state.data.settlementBuildings||{},stageClears:progress.filter(v=>v===true||v?.cleared||Number(v)>0).length,codexSeen:codex.filter(e=>e?.seen).length,codexKills:codex.reduce((n,e)=>n+(Number(e?.kills)||0),0),recruitedCodex:codex.filter(e=>e?.recruited).length};}
function eligibleResidentIds(){const context=residentContext();return SETTLEMENT_RESIDENTS.filter(r=>settlementResidentEligible(r,context)).map(r=>r.id);}
function refreshResidents(meta,migration=false){let changed=false;const eligible=eligibleResidentIds();for(const id of eligible)if(!meta.residents.includes(id)){meta.residents.push(id);if(!migration&&!meta.seenResidentEvents.includes(id)&&!meta.pendingResidentEvents.includes(id))meta.pendingResidentEvents.push(id);changed=true;}return changed;}
function ensure(){let changed=false;if(!state.data.settlementMaterials){state.data.settlementMaterials={wood:0,ore:0,hide:0,veilstone:0};changed=true;}for(const k of ['wood','ore','hide','veilstone'])if(!Number.isFinite(state.data.settlementMaterials[k])){state.data.settlementMaterials[k]=0;changed=true;}if(!state.data.settlementBuildings){state.data.settlementBuildings={hall:0,inn:0,market:0,watch:0,ranch:0};changed=true;}for(const b of SETTLEMENT_BUILDINGS)if(!Number.isFinite(state.data.settlementBuildings[b.id])){state.data.settlementBuildings[b.id]=0;changed=true;}const hall=Math.max(0,Math.floor(state.data.settlementBuildings.hall||0));const reached=settlementReachedEras(hall).map(era=>era.id);let meta=state.data.settlementBuildings[META_KEY];if(!meta||typeof meta!=='object'||Array.isArray(meta)){meta={achievedEras:[...reached],seenEras:[...reached],pendingEvolution:null};state.data.settlementBuildings[META_KEY]=meta;changed=true;}if(!Array.isArray(meta.achievedEras)){meta.achievedEras=[...reached];changed=true;}if(!Array.isArray(meta.seenEras)){meta.seenEras=[...meta.achievedEras];changed=true;}for(const id of reached)if(!meta.achievedEras.includes(id)){meta.achievedEras.push(id);changed=true;}if(meta.pendingEvolution!==null&&typeof meta.pendingEvolution!=='string'){meta.pendingEvolution=null;changed=true;}let residentMigration=false;if(!Array.isArray(meta.residents)){meta.residents=eligibleResidentIds();residentMigration=true;changed=true;}if(!Array.isArray(meta.seenResidentEvents)){meta.seenResidentEvents=[...meta.residents];residentMigration=true;changed=true;}if(!Array.isArray(meta.pendingResidentEvents)){meta.pendingResidentEvents=[];changed=true;}if(refreshResidents(meta,residentMigration))changed=true;if(changed)state.save();return meta;}
ensure();
state.settlementBuildings=SETTLEMENT_BUILDINGS;
state.settlementLevel=function(id){ensure();return Math.max(0,Math.floor(this.data.settlementBuildings[id]||0));};
state.settlementEvolutionHistory=function(){const meta=ensure();return{achievedEras:[...meta.achievedEras],seenEras:[...meta.seenEras],pendingEvolution:meta.pendingEvolution};};
state.consumeSettlementEvolution=function(){const meta=ensure(),id=meta.pendingEvolution;if(!id)return null;const era=settlementReachedEras(this.settlementLevel('hall')).find(x=>x.id===id)||null;meta.pendingEvolution=null;if(era&&!meta.seenEras.includes(id))meta.seenEras.push(id);this.save();return era;};
state.settlementResidents=function(){const meta=ensure();return SETTLEMENT_RESIDENTS.map(resident=>({...resident,joined:meta.residents.includes(resident.id),pending:meta.pendingResidentEvents.includes(resident.id)}));};
state.settlementResidentSummary=function(){const residents=this.settlementResidents(),joined=residents.filter(r=>r.joined);return{joined:joined.length,total:residents.length,byBuilding:Object.fromEntries(SETTLEMENT_BUILDINGS.map(b=>[b.id,joined.filter(r=>r.buildingId===b.id).length]))};};
state.consumeSettlementResidentEvent=function(){const meta=ensure(),id=meta.pendingResidentEvents.shift();if(!id)return null;const resident=SETTLEMENT_RESIDENTS.find(r=>r.id===id)||null;if(resident&&!meta.seenResidentEvents.includes(id))meta.seenResidentEvents.push(id);this.save();return resident;};
state.refreshSettlementResidents=function(){const meta=ensure(),before=meta.residents.length;const changed=refreshResidents(meta,false);if(changed)this.save();return{joined:meta.residents.length-before,pending:[...meta.pendingResidentEvents]};};
const trades=[
  ['merchant','商人','market','goldMult','獲得Gold'],
  ['farmer','農民','ranch','companionExpMult','仲間EXP'],
  ['craftsman','職人','hall','materialMult','素材獲得量'],
  ['alchemist','錬金術師','inn','mpMult','最大MP'],
];
state.lifeSkills=function(){
  const meta=ensure();
  return trades.map(([id,name,building,key,label])=>{
    const lv=this.settlementLevel(building);
    const rank=[1,5,10,15,20].filter(n=>lv>=n).length;
    return {id,name,building,key,label,rank,bonus:rank*2,active:rank>0&&meta.trade===id};
  });
};
state.chooseLifeSkill=function(id){
  if(id!==null&&!this.lifeSkills().some(t=>t.id===id&&t.rank>0))return false;
  ensure().trade=id;
  this.save();
  return true;
};
state.settlementEffect=function(key){ensure();let value=key.endsWith('Mult')?1:0;for(const b of SETTLEMENT_BUILDINGS){const lv=settlementEffectiveLevels(this.settlementLevel(b.id)),e=b.effect||{};if(key==='materialMult'&&e.materialMultPerLv)value+=e.materialMultPerLv*lv;else if(key==='goldMult'&&e.goldMultPerLv)value+=e.goldMultPerLv*lv;else if(key==='dropMult'&&e.dropMultPerLv)value+=e.dropMultPerLv*lv;else if(key==='hpMult'&&e.hpMultPerLv)value+=e.hpMultPerLv*lv;else if(key==='mpMult'&&e.mpMultPerLv)value+=e.mpMultPerLv*lv;else if(key==='companionExpMult'&&e.companionExpMultPerLv)value+=e.companionExpMultPerLv*lv;else if(key==='recruitChanceBonus'&&e.recruitChancePerLv)value+=e.recruitChancePerLv*lv;}
  if(this.data.settlementBuildings[META_KEY]?.trade){
    const skill=this.lifeSkills().find(t=>t.active&&t.key===key);
    if(skill)value+=skill.bonus/100;
  }
  return value;
};
state.canUpgradeSettlement=function(id){ensure();const b=settlementBuilding(id);if(!b)return{ok:false,reason:'unknown'};const lv=this.settlementLevel(id);if(lv>=b.maxLevel)return{ok:false,reason:'max'};const next=lv+1,hall=this.settlementLevel('hall');if(id!=='hall'&&next>hall)return{ok:false,reason:'hall'};const cost=settlementCost(id,next);for(const [k,v] of Object.entries(cost))if((this.data.settlementMaterials[k]||0)<v)return{ok:false,reason:'materials',cost};return{ok:true,cost,next};};
state.upgradeSettlement=function(id){const check=this.canUpgradeSettlement(id);if(!check.ok)return check;for(const [k,v] of Object.entries(check.cost))this.data.settlementMaterials[k]-=v;this.data.settlementBuildings[id]=check.next;let evolution=null;if(id==='hall'){evolution=settlementEraAtMilestone(check.next);if(evolution){const meta=ensure();if(!meta.achievedEras.includes(evolution.id))meta.achievedEras.push(evolution.id);if(!meta.seenEras.includes(evolution.id))meta.pendingEvolution=evolution.id;}}this.refreshSettlementResidents();this.save();return{ok:true,level:check.next,evolution};};
state.addSettlementMaterials=function(bundle){ensure();const mult=this.settlementEffect('materialMult');const gained={};for(const k of ['wood','ore','hide','veilstone']){const n=Math.max(0,Math.round((Number(bundle?.[k])||0)*mult));if(n){this.data.settlementMaterials[k]+=n;gained[k]=n;}}if(Object.keys(gained).length)this.save();return gained;};
const originalGold=state.gainGold.bind(state);state.gainGold=function(amount){return originalGold(amount*this.settlementEffect('goldMult'));};
const originalDrop=state.dropRateMult.bind(state);state.dropRateMult=function(){return originalDrop()*this.settlementEffect('dropMult');};
chainMethod(state, 'getStats', (originalStats) => function settlementStats(){const s=originalStats();s.hp=Math.round(s.hp*this.settlementEffect('hpMult'));s.mp=Math.round(s.mp*this.settlementEffect('mpMult'));return s;});
if(state.gainPartyCompanionExp){const originalPartyExp=state.gainPartyCompanionExp.bind(state);state.gainPartyCompanionExp=function(amount){return originalPartyExp(amount*this.settlementEffect('companionExpMult'));};}
const originalFinish=BattleEngine.prototype._finishBattle;BattleEngine.prototype._finishBattle=function settlementFinish(cleared,retreated){originalFinish.call(this,cleared,retreated);if(!cleared||retreated||!this.stage||!this.finalResult)return;const gained=state.addSettlementMaterials(settlementMaterialYield(this.stage));state.refreshSettlementResidents?.();if(Object.keys(gained).length)this.finalResult.settlementMaterials=gained;};

// Construction goals only reserve stock when quoting a project exchange.
// All construction still goes through the normal building and ranch upgrade APIs.
const resources=['wood','ore','hide','veilstone'];
const stoneRates={wood:150,ore:100,hide:120};
const bundle=fn=>Object.fromEntries(resources.map(k=>[k,fn(k)]));

state.constructionOptions=function(){
  return [...this.settlementBuildings,...(this.ranchFacilities||[])].map(b=>{
    const facility=!this.settlementBuildings.includes(b);
    const level=facility?this.ranchFacilityLevel(b.id):this.settlementLevel(b.id);
    return {id:b.id,name:b.name,level,max:b.maxLevel,facility};
  });
};

state.constructionPlan=function(id,target){
  const options=this.constructionOptions(),goal=options.find(b=>b.id===id);
  if(!goal||!Number.isInteger(target)||target<1||target>goal.max)return null;
  const cost=bundle(()=>0),steps=[];
  const add=(building,end)=>{
    const b=options.find(x=>x.id===building);
    const def=(b.facility?this.ranchFacilities:this.settlementBuildings).find(x=>x.id===building);
    for(let level=b.level+1;level<=end;level++){
      const price=def.costs[level-1];
      for(const key of resources)cost[key]+=price[key]||0;
      steps.push({id:building,name:b.name,level,facility:b.facility,cost:{...price}});
    }
  };
  if(goal.level<target){
    if(id!=='hall')add('hall',target);
    if(goal.facility)add('ranch',target);
    add(id,target);
  }
  const have=this.data.settlementMaterials;
  const missing=bundle(k=>Math.max(0,cost[k]-have[k]));
  const spare=bundle(k=>Math.max(0,have[k]-cost[k]));
  const next=steps[0]||null;
  const ready=!!next&&resources.every(k=>have[k]>=(next.cost[k]||0));
  return {id,target,name:goal.name,level:goal.level,cost,missing,spare,next,ready,steps:steps.length};
};

state.pinConstruction=function(id,target){
  const meta=ensure();
  if(id===null){delete meta.buildGoal;this.save();return true;}
  const plan=this.constructionPlan(id,target);
  if(!plan?.next)return false;
  meta.buildGoal={id,target,start:bundle(k=>this.data.settlementMaterials[k])};
  this.save();return true;
};

state.pinnedConstruction=function(){
  const saved=this.data.settlementBuildings?.[META_KEY]?.buildGoal;
  if(!saved)return null;
  const plan=this.constructionPlan(saved.id,saved.target);
  if(!plan)return null;
  plan.delta=bundle(k=>this.data.settlementMaterials[k]-(saved.start?.[k]??this.data.settlementMaterials[k]));
  return plan;
};

state.projectTrades=function(){
  const plan=this.pinnedConstruction(),market=this.settlementLevel('market');
  if(!plan?.next||market<1)return [];
  const trades=[];
  for(const to of resources){
    if(!plan.missing[to] || (to==='veilstone'&&market<5))continue;
    for(const from of ['wood','ore','hide']){
      if(from===to)continue;
      const rate=to==='veilstone'?stoneRates[from]:3;
      const max=Math.min(Math.floor(plan.spare[from]/rate),plan.missing[to]);
      if(max>0)trades.push({id:plan.id,target:plan.target,from,to,rate,max});
    }
  }
  return trades;
};

state.exchangeForProject=function(quote,amount){
  if(!quote||!Number.isSafeInteger(amount)||amount<=0)return false;
  const trade=this.projectTrades().find(t=>['id','target','from','to','rate'].every(k=>t[k]===quote[k]));
  if(!trade||amount>trade.max)return false;
  const stock=this.data.settlementMaterials;
  stock[trade.from]-=amount*trade.rate;
  stock[trade.to]+=amount;
  this.save();return true;
};
