/* v6.8 — dispatch snapshots, independent cycle-based missions, trade credits.
   Legacy settlement and real-time ranch expeditions retain their own saves. */
import {state} from '../state.js';
import {pushCompanionMemory} from '../data/companionMemory.js';
import {CHAPTERS,finalStageOf,trailView} from '../data/stages.js';
import {regionalExpeditionRegion} from '../data/regionalExpeditions.js';

const dict=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const int=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const resource=v=>Number.isFinite(v)?Math.max(0,v):0;
const currency={gold:'gold',essence:'weaponEssence',manastone:'manastone'};
const key=n=>'ch'+n;
const copy=v=>JSON.parse(JSON.stringify(v));
const cycle=()=>int(state.settlementSeasonState?.().cycle);
const level=k=>state.settlementLevel?.(k)||0;
function read(){return dict(state.data.settlementBuildings?.__settlement3?.regionalExpeditions);}
function list(){return (Array.isArray(read().active)?read().active:[]).filter(x=>x&&regionalExpeditionRegion(x.chapter)?.missions.some(m=>m.id===x.mission)&&Array.isArray(x.members)&&typeof x.id==='string');}
function entry(n){return dict(dict(read().regions)[key(n)]);}
function write(){
  const buildings=state.data.settlementBuildings=dict(state.data.settlementBuildings);
  const meta=buildings.__settlement3=dict(buildings.__settlement3);
  const root=meta.regionalExpeditions=dict(meta.regionalExpeditions);
  root.active=list();root.regions=dict(root.regions);return root;
}
function edit(n){const root=write(),r=root.regions[key(n)]=entry(n);r.completed=dict(r.completed);r.purchased=dict(r.purchased);return r;}
function canPay(b){
  return Object.entries(currency).every(([k,f])=>resource(state.data[f])>=(b[k]||0))&&
    Object.entries(b.materials||{}).every(([k,v])=>resource(state.data.settlementMaterials?.[k])>=v);
}
function change(b,sign){
  const d=state.data;
  for(const [k,f] of Object.entries(currency))if(b[k])d[f]=resource(d[f])+sign*b[k];
  d.settlementMaterials={wood:0,ore:0,hide:0,veilstone:0,...dict(d.settlementMaterials)};
  for(const [k,v] of Object.entries(b.materials||{}))d.settlementMaterials[k]=resource(d.settlementMaterials[k])+sign*v;
}
function progress(n){
  const ch=CHAPTERS.find(c=>c.id===key(n));
  const available=ch.stages.some(s=>/^\d+-\d+$/.test(s.id)&&state.data.stageProgress?.[s.id]?.cleared);
  const trail=trailView(ch,finalStageOf(ch),state.data);
  return {available,marks:trail.marks,boss:trail.bossCleared};
}
const missionUnlocked=(m,p)=>p.available&&level('hall')>=m.hall&&level('ranch')>=m.ranch&&(p.marks&m.marks)===m.marks&&(m.id!=='sanctum'||p.boss);
state.regionalExpeditionCapacity=function(){return level('ranch')>=10?3:level('ranch')>=5?2:level('ranch')>=1?1:0;};
state.isRegionalExpeditionMember=function(id){return list().some(run=>run.members.includes(id));};
function memberBlock(c){
  const id=c.id;
  if(c.instance.favorite)return 'お気に入り';
  if(state.activeCompanionIds?.().includes(id))return '戦闘編成中';
  if(state.ranchTrainees?.().includes(id))return '訓練枠';
  if(state.isRegionalExpeditionMember(id))return '地域遠征中';
  if(state.settlementExpeditionState?.().active?.members.includes('companion:'+id))return '拠点遠征中';
  if((state.data.ranchExpeditions||[]).some(r=>!r.claimed&&r.instanceIds?.includes(id)))return '牧場遠征中';
  return null;
}
function affinity(c,m){
  const s=c.species,local=(s.regionalTrail?.chapter||s.regionalHybrid?.chapter)===m.chapter||s.regionId===key(m.chapter);
  const role=m.roles.includes(s.role),field=(s.field||[]).some(f=>m.fields.includes(f));
  return {local,role,field,points:Number(local)*2+Number(role)+Number(field)};
}
state.regionalExpeditionMembers=function(n,id){
  const m=regionalExpeditionRegion(n)?.missions.find(x=>x.id===id);if(!m)return [];
  return this.companionList().map(c=>({id:c.id,name:c.instance.nickname||c.species.name,level:c.instance.level,role:c.species.roleName||c.species.role||'汎用',blocked:memberBlock(c),...affinity(c,m)}))
    .sort((a,b)=>Number(!!a.blocked)-Number(!!b.blocked)||b.points-a.points||b.level-a.level);
};
state.regionalExpeditionRuns=function(){
  const now=cycle();
  return list().map(r=>({...copy(r),remaining:Math.max(0,int(r.targetCycle)-now),ready:now>=int(r.targetCycle)}));
};
state.regionalExpeditionStatus=function(n){
  const region=regionalExpeditionRegion(n);if(!region)return null;
  const p=progress(n),r=entry(n),runs=this.regionalExpeditionRuns(),busy=runs.some(x=>x.chapter===n);
  const completed=region.missions.reduce((a,m)=>a+int(r.completed?.[m.id]),0);
  const discovered=completed>0,secured=r.secured===true,market=level('hall')>=3&&level('market')>=1;
  const missions=region.missions.map(m=>({...m,unlocked:missionUnlocked(m,p),completed:int(r.completed?.[m.id]),canDispatch:missionUnlocked(m,p)&&!busy&&runs.length<this.regionalExpeditionCapacity()&&canPay(m.cost)}));
  const offers=region.offers.map(o=>{
    const credits=Math.max(0,int(r.completed?.[o.id])-int(r.purchased?.[o.id]));
    return {...o,credits,purchased:int(r.purchased?.[o.id]),canBuy:market&&secured&&credits>0&&canPay(o.cost)};
  });
  return {region,...p,missions,offers,busy,completed,discovered,secured,market,canSecure:discovered&&market&&!secured&&canPay(region.route.cost)};
};
state.quoteRegionalExpedition=function(n,id,members=[]){
  const status=this.regionalExpeditionStatus(n),m=status?.missions.find(x=>x.id===id);
  if(!m?.unlocked)return {ok:false,reason:'locked'};
  if(status.busy||this.regionalExpeditionRuns().length>=this.regionalExpeditionCapacity())return {ok:false,reason:'capacity'};
  if(!Array.isArray(members)||new Set(members).size!==members.length||members.length<m.min||members.length>m.max)return {ok:false,reason:'members'};
  const pool=this.regionalExpeditionMembers(n,id),chosen=members.map(cid=>pool.find(c=>c.id===cid));
  if(chosen.some(c=>!c||c.blocked))return {ok:false,reason:'members'};
  const bonus=Math.min(6,chosen.reduce((sum,c)=>sum+c.points,0));
  const reward=copy(m.reward);reward.materials[status.region.material]+=bonus;
  return {ok:canPay(m.cost),reason:canPay(m.cost)?null:'cost',cost:copy(m.cost),reward,bonus,exp:m.exp,cycles:m.cycles,members:chosen.map(c=>({id:c.id,name:c.name,points:c.points}))};
};
state.dispatchRegionalExpedition=function(n,id,members){
  const q=this.quoteRegionalExpedition(n,id,members);if(!q.ok)return q;
  const root=write();root.serial=int(root.serial)+1;
  const start=cycle(),run={id:'regional_'+root.serial,chapter:n,mission:id,startCycle:start,targetCycle:start+q.cycles,members:[...members],memberNames:q.members.map(c=>c.name),reward:q.reward,exp:q.exp,bonus:q.bonus,cost:q.cost};
  change(q.cost,-1);root.active.push(run);this.save();return {ok:true,run:copy(run)};
};
state.cancelRegionalExpedition=function(id){
  const run=this.regionalExpeditionRuns().find(r=>r.id===id);
  if(!run||run.ready)return {ok:false,reason:run?'ready':'missing'};
  const root=write();root.active=root.active.filter(r=>r.id!==id);this.save();return {ok:true};
};
state.claimRegionalExpedition=function(id){
  const run=this.regionalExpeditionRuns().find(r=>r.id===id);
  if(!run||!run.ready)return {ok:false,reason:run?'traveling':'missing'};
  // Consume the active record before any existing EXP/save callbacks.
  const r=edit(run.chapter),root=read();root.active=root.active.filter(x=>x.id!==id);
  r.completed[run.mission]=int(r.completed[run.mission])+1;change(run.reward,1);this.save();
  for(const member of run.members){
    this.gainCompanionExp?.(run.exp,member);
    const name=regionalExpeditionRegion(run.chapter).missions.find(m=>m.id===run.mission).name;
    pushCompanionMemory(this.data.companionInstances?.[member],name+'から帰還した');
  }
  this.recordSettlementFactionActivity?.('tamers',1);this.save();
  return {ok:true,reward:run.reward,exp:run.exp,chapter:run.chapter,mission:run.mission};
};
state.secureRegionalTradeRoute=function(n){
  const s=this.regionalExpeditionStatus(n);if(!s?.canSecure)return {ok:false,reason:s?.secured?'secured':'locked'};
  change(s.region.route.cost,-1);edit(n).secured=true;this.save();return {ok:true};
};
state.buyRegionalTradeOffer=function(n,id){
  const o=this.regionalExpeditionStatus(n)?.offers.find(x=>x.id===id);
  if(!o?.canBuy)return {ok:false,reason:'locked'};
  change(o.cost,-1);change(o.reward,1);const r=edit(n);r.purchased[id]=int(r.purchased[id])+1;this.save();return {ok:true,reward:copy(o.reward)};
};
