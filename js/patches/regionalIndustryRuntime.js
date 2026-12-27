/* v6.9 — additive local facilities, shared goods, active processing, staffed
   bonuses and finite expedition-backed contracts. No new timer/save root. */
import {state} from '../state.js';
import {regionalIndustryRegion} from '../data/regionalIndustry.js';

const dict=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const num=v=>Number.isFinite(v)?Math.max(0,v):0;
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const key=n=>'ch'+n;
const currencies={gold:'gold',manastone:'manastone',essence:'weaponEssence'};
const copy=v=>JSON.parse(JSON.stringify(v));
function readProduction(){return dict(state.data.settlementBuildings?.__settlement3?.production);}
function readIndustry(){return dict(readProduction().regionalIndustry);}
function row(n){return dict(dict(readIndustry().regions)[key(n)]);}
function edit(n){
  const buildings=state.data.settlementBuildings=dict(state.data.settlementBuildings);
  const meta=buildings.__settlement3=dict(buildings.__settlement3);
  const production=meta.production=dict(meta.production);
  production.goods=dict(production.goods);production.crafted=dict(production.crafted);
  const industry=production.regionalIndustry=dict(production.regionalIndustry);
  industry.regions=dict(industry.regions);
  const r=industry.regions[key(n)]=row(n);
  r.levels=dict(r.levels);r.workers=dict(r.workers);r.crafted=dict(r.crafted);r.delivered=dict(r.delivered);
  return r;
}
function facilityLevel(n,id){return Math.min(3,count(row(n).levels?.[id]));}
function canPay(b={}){
  return Object.entries(currencies).every(([k,f])=>num(state.data[f])>=(b[k]||0))&&
    Object.entries(b.materials||{}).every(([k,v])=>num(state.data.settlementMaterials?.[k])>=v)&&
    Object.entries(b.goods||{}).every(([k,v])=>num(readProduction().goods?.[k])>=v);
}
function change(b,sign){
  const d=state.data,goods=readProduction().goods;
  for(const [k,f] of Object.entries(currencies))if(b[k])d[f]=num(d[f])+sign*b[k];
  d.settlementMaterials={wood:0,ore:0,hide:0,veilstone:0,...dict(d.settlementMaterials)};
  for(const [k,v] of Object.entries(b.materials||{}))d.settlementMaterials[k]=num(d.settlementMaterials[k])+sign*v;
  for(const [k,v] of Object.entries(b.goods||{}))goods[k]=num(goods[k])+sign*v;
}
function scaled(b,m){
  const out={};
  for(const k of Object.keys(currencies))if(b[k])out[k]=b[k]*m;
  for(const k of ['materials','goods'])if(b[k])out[k]=Object.fromEntries(Object.entries(b[k]).map(([id,v])=>[id,v*m]));
  return out;
}
function gate(f,p){
  return !!p?.available&&state.settlementLevel('hall')>=f.hall&&state.settlementLevel(f.building)>=f.buildingLevel&&
    (p.marks&f.marks)===f.marks&&(!f.prerequisite||facilityLevel(f.chapter,f.prerequisite)>0)&&(!f.route||p.boss&&p.secured);
}
function assignment(id){
  if(!id)return null;
  for(const [chapter,r] of Object.entries(dict(readIndustry().regions))){
    for(const [facility,member] of Object.entries(dict(r?.workers)))if(member===id)return{chapter:Number(chapter.slice(2)),facility};
  }
  return null;
}
function workerBlocked(id,c){
  if(!c)return '仲間が不在';
  if(state.activeCompanionIds?.().includes(id))return '戦闘編成中';
  if(state.ranchTrainees?.().includes(id))return '訓練枠';
  if(state.isRegionalExpeditionMember?.(id))return '地域遠征中';
  if(state.settlementExpeditionState?.().active?.members?.includes('companion:'+id))return '拠点遠征中';
  if((state.data.ranchExpeditions||[]).some(r=>!r.claimed&&r.instanceIds?.includes(id)))return '牧場遠征中';
  return null;
}
function workerInfo(n,f,id){
  if(!id)return null;
  const c=state.getCompanion?.(id),blocked=workerBlocked(id,c),s=c?.species;
  if(!s)return {id,name:'不在の仲間',blocked,points:0};
  const native=(s.regionalTrail?.chapter||s.regionalHybrid?.chapter)===n||s.regionId===key(n);
  const role=f.roles.includes(s.role),field=(s.field||[]).some(x=>f.fields.includes(x));
  return {id,name:c.instance.nickname||s.name,role:s.roleName||s.role||'汎用',level:c.instance.level,native,points:Number(native)*2+Number(role)+Number(field),blocked};
}
function worker(n,f,l){
  const w=workerInfo(n,f,row(n).workers?.[f.id]);
  return {worker:w,bonus:w&&!w.blocked&&w.points>0?(l>=3&&w.points>=3?2:1):0};
}
state.regionalIndustryGoods=function(n){
  const region=regionalIndustryRegion(n);
  return region?region.products.map(g=>({...g,amount:count(readProduction().goods?.[g.id])})):[];
};
state.regionalIndustryWorkers=function(n,id){
  const f=regionalIndustryRegion(n)?.facilities.find(x=>x.id===id);if(!f)return [];
  return this.companionList().map(c=>{
    const w=workerInfo(n,f,c.id),a=assignment(c.id);
    return {...w,assigned:a,blocked:w.blocked||(a&&(a.chapter!==n||a.facility!==id)?'他の施設に配置中':null)};
  }).sort((a,b)=>Number(!!a.blocked)-Number(!!b.blocked)||b.points-a.points||b.level-a.level);
};
state.setRegionalIndustryWorker=function(n,id,member){
  const f=regionalIndustryRegion(n)?.facilities.find(x=>x.id===id);
  if(!f||facilityLevel(n,id)<1)return {ok:false,reason:'locked'};
  if(member!==null){
    if(typeof member!=='string'||!member)return {ok:false,reason:'member'};
    const w=workerInfo(n,f,member),a=assignment(member);
    if(!w||w.blocked||a&&(a.chapter!==n||a.facility!==id))return {ok:false,reason:'member'};
  }
  const r=edit(n);
  if(member===null)delete r.workers[id];else r.workers[id]=member;
  this.save();return {ok:true};
};
state.regionalIndustryStatus=function(n){
  const region=regionalIndustryRegion(n);if(!region)return null;
  const p=this.regionalExpeditionStatus(n),r=row(n);
  const facilities=region.facilities.map(f=>{
    const level=facilityLevel(n,f.id),unlocked=gate(f,p),nextCost=f.upgrades[level]||null;
    return {...f,level,unlocked,nextCost,canUpgrade:unlocked&&!!nextCost&&canPay(nextCost),...worker(n,f,level)};
  });
  const recipes=region.recipes.map(rec=>{
    const f=facilities.find(f=>f.id===rec.facility);
    return {...rec,unlocked:f.unlocked&&f.level>=rec.level,crafted:count(r.crafted?.[rec.id]),bonus:f.bonus+(f.level===3?1:0)};
  });
  return {region,available:!!p.available,secured:!!p.secured,goods:this.regionalIndustryGoods(n),facilities,recipes};
};
state.upgradeRegionalIndustry=function(n,id){
  const f=this.regionalIndustryStatus(n)?.facilities.find(x=>x.id===id);
  if(!f?.canUpgrade)return {ok:false,reason:f?.level===3?'max':f?.unlocked?'cost':'locked'};
  const r=edit(n);change(f.nextCost,-1);r.levels[id]=f.level+1;this.save();return {ok:true,level:f.level+1};
};
state.quoteRegionalIndustry=function(n,id,batches=1){
  if(!Number.isInteger(batches)||batches<1||batches>10)return {ok:false,reason:'batch'};
  const recipe=this.regionalIndustryStatus(n)?.recipes.find(r=>r.id===id);
  if(!recipe?.unlocked)return {ok:false,reason:'locked'};
  const cost=scaled(recipe.cost,batches),amount=(recipe.output.amount+recipe.bonus)*batches,affordable=canPay(cost);
  return {ok:affordable,reason:affordable?null:'cost',cost,reward:{goods:{[recipe.output.id]:amount}},amount,bonus:recipe.bonus*batches,batches};
};
state.craftRegionalIndustry=function(n,id,batches=1){
  const q=this.quoteRegionalIndustry(n,id,batches);if(!q.ok)return q;
  const r=edit(n);change(q.cost,-1);change(q.reward,1);r.crafted[id]=count(r.crafted[id])+batches;
  this.save();return {...q,reward:copy(q.reward)};
};
state.regionalIndustryContracts=function(n){
  const r=regionalIndustryRegion(n);if(!r)return [];
  const p=this.regionalExpeditionStatus(n),entry=row(n);
  return r.contracts.map(o=>{
    const m=p.missions.find(m=>m.id===o.mission),sold=count(entry.delivered?.[o.id]);
    let earned=count(m?.completed),linked=true;
    if(o.partner){
      const other=this.regionalExpeditionStatus(o.partner);
      // Both routes must be secured, and each participating supply chain must
      // actually use a v6.8 trade credit. These counters only authorize orders.
      earned=Math.min(count(p.offers.find(x=>x.id==='sanctum')?.purchased),count(other.offers.find(x=>x.id==='gather')?.purchased));
      linked=other.secured&&facilityLevel(o.partner,'refinery')>0;
    }
    const credits=Math.max(0,earned-sold);
    const unlocked=p.secured&&facilityLevel(n,o.facility)>0&&state.settlementLevel('hall')>=(o.hall||3)&&linked;
    return {...o,sold,credits,unlocked,canDeliver:unlocked&&credits>0&&canPay(o.cost)};
  });
};
state.deliverRegionalIndustry=function(n,id){
  const q=this.regionalIndustryContracts(n).find(o=>o.id===id);
  if(!q?.canDeliver)return {ok:false,reason:!q?.unlocked?'locked':!q.credits?'credit':'cost'};
  const r=edit(n);change(q.cost,-1);change(q.reward,1);r.delivered[id]=count(r.delivered[id])+1;
  this.save();return {ok:true,reward:copy(q.reward)};
};
