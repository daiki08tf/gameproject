/* Region commissions use the same inventory and fixed Set authority as Abyss gear.
   Collection milestones are manually claimed once, so v6.3 discoveries are
   recognized without retroactive random grants or a save migration. */
import { state } from '../state.js';
import { regionalForgeRegion, regionalForgeCount, regionalRewardEligible } from '../data/regionalForge.js';
import { regionalLootCount } from '../data/regionalLoot.js';

const CURRENCY={gold:'gold',essence:'weaponEssence',manastone:'manastone'};
const MATERIAL_KEYS=['wood','ore','hide','veilstone'];
function ownCount(data,id) {
  return (Number(data.inventory?.[id])||0)+Object.values(data.equipped||{}).filter(x=>x===id).length;
}
function missingFor(data,bundle) {
  const missing={};
  for(const [key,field] of Object.entries(CURRENCY)){
    const need=Math.max(0,(bundle[key]||0)-(Number(data[field])||0));
    if(need)missing[key]=need;
  }
  const materials={};
  for(const [key,amount] of Object.entries(bundle.materials||{})){
    const need=Math.max(0,amount-(Number(data.settlementMaterials?.[key])||0));
    if(need)materials[key]=need;
  }
  if(Object.keys(materials).length)missing.materials=materials;
  return missing;
}
// Exact fixed grants/spends. No passive multiplier or materials exchange rate.
function adjust(data,bundle,direction){
  for(const [key,field] of Object.entries(CURRENCY)){
    if(bundle[key])data[field]=(Number(data[field])||0)+direction*bundle[key];
  }
  if(Object.values(bundle.materials||{}).some(Boolean)){
    data.settlementMaterials??=Object.fromEntries(MATERIAL_KEYS.map(key=>[key,0]));
    for(const [key,amount] of Object.entries(bundle.materials)){
      if(amount)data.settlementMaterials[key]=(Number(data.settlementMaterials[key])||0)+direction*amount;
    }
  }
}
state.regionalForgeStatus=function(n){
  const region=regionalForgeRegion(n);
  if(!region)return null;
  const record=this.data.trailJournal?.['ch'+n]||{};
  const collected=regionalLootCount(record.lootMask),crafted=regionalForgeCount(record.forgeMask);
  const equipped=this.equipmentSetCounts?.()[region.setId]||0;
  const recipes=region.recipes.map(recipe=>{
    const owned=ownCount(this.data,recipe.id)>0;
    const unlocked=collected>=recipe.required;
    const missing=missingFor(this.data,recipe.cost);
    return {...recipe,owned,unlocked,crafted:!!(record.forgeMask&recipe.bit),
      missing,canForge:unlocked&&!owned&&!Object.keys(missing).length};
  });
  const rewards=region.rewards.map(reward=>{
    const claimed=!!(record.rewardMask&reward.bit),eligible=regionalRewardEligible(reward,record);
    return {...reward,claimed,eligible,canClaim:eligible&&!claimed};
  });
  return {region,collected,crafted,equipped,recipes,rewards};
};
state.claimRegionalReward=function(n,id){
  const status=this.regionalForgeStatus(n),reward=status?.rewards.find(row=>row.id===id);
  if(!reward?.canClaim)return {ok:false,reason:reward?.claimed?'claimed':'locked'};
  const record=this.data.trailJournal['ch'+n];
  record.rewardMask=((record.rewardMask|0)&15)|reward.bit;
  adjust(this.data,reward.grant,1);
  this.save();
  return {ok:true,grant:reward.grant,id};
};
state.forgeRegionalEquipment=function(n,id){
  const status=this.regionalForgeStatus(n),recipe=status?.recipes.find(row=>row.id===id);
  if(!recipe?.canForge)return {ok:false,reason:recipe?.owned?'owned':recipe?.unlocked?'materials':'locked'};
  const record=this.data.trailJournal['ch'+n];
  const beforeMask=(record.forgeMask|0)&7,previous=this.data.inventory[recipe.id]||0;
  // Fixed gear goes through the existing addItem() authority. Its save
  // includes the committed payment and history together with the item.
  adjust(this.data,recipe.cost,-1);
  record.forgeMask=beforeMask|recipe.bit;
  try {
    this.addItem(recipe.id,1);
    if(this.data.inventory[recipe.id]!==previous+1)throw new Error('Fixed set grant failed');
  } catch(err) {
    adjust(this.data,recipe.cost,1);
    record.forgeMask=beforeMask;
    if(previous)this.data.inventory[recipe.id]=previous;
    else delete this.data.inventory[recipe.id];
    this.save();
    return {ok:false,reason:'grant'};
  }
  this.save();
  return {ok:true,itemId:recipe.id,cost:recipe.cost};
};
