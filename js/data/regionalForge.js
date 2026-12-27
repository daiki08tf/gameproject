/* v6.4 — region collection / fixed Set commissions.
   Uses only existing currencies, settlement materials, inventory and set runtime.
   The three recipe/reward bits are stable save identities, separate from lootMask. */
import { regionalLootTheme, regionalGearBudget, regionalLootCount } from './regionalLoot.js';
import { chapterMult } from './chapters.js';
import { trailSanctum } from './trailSanctums.js';
import { WEAPON_CODEX_LAYER } from './balance.js';

const PROFILES = [
  {name:'巡護',style:'守備',two:{desc:'HP+5% / DEF+5%',statMult:{hp:1.05,def:1.05}},three:{desc:'防御後、次の被弾にATKの32%で反撃',effects:[{trigger:'onGuard',kind:'guardCounter',power:.32}]}},
  {name:'追風',style:'俊敏',two:{desc:'SPD+6% / 回避+2pt',statMult:{spd:1.06},statAdd:{evasion:.02}},three:{desc:'先攻時のダメージ+8%',effects:[{trigger:'passive',kind:'firstStrikeBonus',power:.08}]}},
  {name:'封印',style:'魔力',two:{desc:'MAG+5% / MP+5%',statMult:{mag:1.05,mp:1.05}},three:{desc:'呪文ダメージ+8%',effects:[{trigger:'passive',kind:'spellDmgAdd',power:.08}]}},
  {name:'不凍',style:'持久',two:{desc:'HP+6% / MP+4%',statMult:{hp:1.06,mp:1.04}},three:{desc:'毎秒最大HPの0.35%回復',effects:[{trigger:'passive',kind:'regen',power:.0035}]}},
  {name:'熾攻',style:'攻撃',two:{desc:'ATK+6%',statMult:{atk:1.06}},three:{desc:'Boss・Eliteへのダメージ+8%',effects:[{trigger:'passive',kind:'bossDmg',power:.08}]}},
  {name:'還律',style:'継戦',two:{desc:'MP+6% / MAG+4%',statMult:{mp:1.06,mag:1.04}},three:{desc:'呪文消費MP-7%',effects:[{trigger:'passive',kind:'mpCostReduce',power:.07}]}},
  {name:'裂帆',style:'会心',two:{desc:'会心率+3pt / 防御貫通+3pt',statAdd:{critPct:3,armorPen:.03}},three:{desc:'会心時6%でATKの35%追撃（1行動1回）',effects:[{trigger:'onCrit',kind:'critExtraAttack',chance:.06,power:.35,perActionCap:1}]}},
  {name:'夜狩',style:'吸収',two:{desc:'ATK+4% / DEF+4%',statMult:{atk:1.04,def:1.04}},three:{desc:'命中ダメージの2%をHP回復',effects:[{trigger:'onHit',kind:'lifesteal',chance:1,power:.02}]}},
];
const SLOTS=['head','body','accessory','shield'];
const SLOT_NAMES={head:'冠',body:'甲衣',accessory:'証輪',shield:'盾'};
const RATIOS={head:{def:.65,mag:.45,mp:1},body:{def:1,hp:2},accessory:{hp:.7,atk:.45,mag:.45,crit:.4},shield:{def:1,hp:1.5}};
const REWARD_THRESHOLDS=[2,4,6];
const fmtGold=(base,n)=>Math.round(base*chapterMult(n));
const forgeTier=n=>Math.floor((n-1)/8);
const materialBundle=(key,amount,ore=0)=>({ore,...(key==='ore'?{ore:amount+ore}:{[key]:amount})});

function buildRegion(n) {
  const theme=regionalLootTheme(n),site=trailSanctum(n);
  const profile=PROFILES[(n-1)%PROFILES.length],setId='regional_'+n;
  // One of the four armor slots is omitted on a rotating basis.
  const slots=SLOTS.filter((_,i)=>i!==(n+2)%SLOTS.length);
  const name=theme+'の'+profile.name;
  const set={name,regionalChapter:n,forgeOnly:true,style:profile.style,bonuses:{2:profile.two,3:profile.three}};
  const rarity=n<=8?'epic':n<=24?'legendary':'mythic';
  const recipes=slots.map((slot,index)=>{
    const bit=1<<index,required=REWARD_THRESHOLDS[index];
    const id='ch'+n+'_regional_set_'+slot;
    // Near chapter Epic stat budgets: fixed set utility is a trade-off, not
    // an automatic replacement for high-roll random or later Abyss gear.
    const stats=regionalGearBudget(slot,n,RATIOS[slot],[.96,1,1.04][index]);
    const item={id,name:name+SLOT_NAMES[slot],slot,rarity,setId,fixedSet:true,stats,
      regionalForge:{chapter:n,bit,required},lore:site.label+'の記録から復元された固定装備。',
      implicit:{desc:'《'+name+'セット》2部位: '+profile.two.desc+' / 3部位: '+profile.three.desc}};
    const cost={
      gold:Math.max(fmtGold([220,360,560][index],n),(WEAPON_CODEX_LAYER.SELL_GOLD[rarity]||0)+100),
      essence:Math.max([6,9,13][index]+forgeTier(n)*2,(WEAPON_CODEX_LAYER.DISMANTLE_ESSENCE[rarity]||0)+2),
      manastone:[2,4,6][index]+Math.floor((n-1)/12),
      materials:materialBundle(site.material,[3,5,8][index]+forgeTier(n),[2,3,4][index]),
    };
    return {id,bit,required,item,cost};
  });
  const rewards=REWARD_THRESHOLDS.map((required,i)=>({
    id:'loot'+required,bit:1<<i,label:required+'種類収集',required,
    grant:{gold:fmtGold([120,200,360][i],n),essence:[3,5,8][i]+forgeTier(n),
      manastone:[2,3,5][i],materials:materialBundle(site.material,[2,3,5][i]+forgeTier(n))},
  }));
  rewards.push({id:'set3',bit:8,label:'セット3部位製作',forge:true,required:3,
    grant:{gold:fmtGold(450,n),essence:9+forgeTier(n),manastone:6,
      materials:materialBundle(site.material,6+forgeTier(n),3)}});
  return {chapter:n,setId,name,site:site.label,set,recipes,rewards};
}
export const REGIONAL_FORGE_REGIONS=Object.freeze(Array.from({length:48},(_,i)=>buildRegion(i+1)));
export const REGIONAL_SET_DEFINITIONS=Object.freeze(Object.fromEntries(REGIONAL_FORGE_REGIONS.map(r=>[r.setId,r.set])));
export const REGIONAL_SET_EQUIPMENT=Object.freeze(REGIONAL_FORGE_REGIONS.flatMap(r=>r.recipes.map(row=>row.item)));
export function regionalForgeRegion(n){
  return Number.isInteger(n)&&n>=1&&n<=REGIONAL_FORGE_REGIONS.length?REGIONAL_FORGE_REGIONS[n-1]:null;
}
export function regionalForgeCount(mask){
  return [1,2,4].filter(bit=>(mask|0)&bit).length;
}
export function regionalRewardEligible(reward,record){
  return (reward.forge?regionalForgeCount(record?.forgeMask):regionalLootCount(record?.lootMask))>=reward.required;
}
export function regionalCostText(bundle,materialNames){
  const rows=[];
  for(const [key,label] of [['gold','Gold'],['essence','武器の欠片'],['manastone','魔石']]){
    if(bundle[key])rows.push(label+' '+bundle[key].toLocaleString());
  }
  for(const [key,amount] of Object.entries(bundle.materials||{})){
    if(amount)rows.push((materialNames[key]?.name||key)+' '+amount.toLocaleString());
  }
  return rows.join(' ／ ');
}
