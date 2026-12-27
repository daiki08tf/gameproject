/* ============================================================
   Companion 3.0 — Breeding / Genetics
   ============================================================ */
import { COMPANION_SPECIES, COMPANION_NATURES, COMPANION_RARITY } from './companions.js';
import { COMPANION_ROLES, PHASE12_SPECIAL_HYBRIDS } from './phase12CompanionPack.js';
import { CP2_SPECIAL_HYBRIDS } from './contentPackIICD.js';
import { REGIONAL_COMPANION_CROSSES, regionalBreedingCost } from './regionalCompanions.js';

export const BREEDING_COST = Object.freeze({ gold: 12000, manastone: 18 });
// Six first crosses, four second crosses and two final crosses.
// The growth vectors use HP, MP, ATK, DEF, MAG, SPD in that order.
function cross(id,name,icon,role,base,growth,traits,normal,special,level){
  const stats=([hp,mp,atk,def,mag,spd])=>({hp,mp,atk,def,mag,spd});
  return {id,name,icon,role,baseStats:stats(base),growth:stats(growth),traits,
    skills:[{level:1,id:normal},{level,id:special}]};
}
export const VALE_CROSSES=Object.freeze({
  'ch2_fast_companion+slime':cross('dew_wing','露羽モモンガ','露','sustain',[51,20,7,8,14,15],[5.6,1.9,1,1.4,2.3,1.6],['幻走','ぷにぷにボディ'],'crystal_ray','dew_mend',8),
  'bat+goblin':cross('dusk_owl','宵闇フクロウ','宵','debuffer',[52,19,9,7,15,18],[5.4,1.8,1.2,1.3,2.4,1.8],['夜目','悪知恵'],'crystal_ray','dusk_call',8),
  'crystal_bug+slime':cross('opal_shell','虹殻ガメ','殻','guardian',[94,16,14,22,12,6],[9.1,1.6,2.1,3.1,1.8,.7],['晶殻','ぷにぷにボディ'],'body_attack','shell_guard',12),
  'goblin+iron_hound':cross('copper_badger','銅爪アナグマ','銅','breaker',[108,16,26,18,7,13],[9.6,1.4,3.5,2.4,1.1,1.4],['機械装甲','悪知恵'],'iron_fang','copper_rend',12),
  'ash_soldier+thunder_beast':cross('storm_ram','雷火の牡羊','雷','attacker',[121,21,31,18,15,23],[10.1,1.7,3.8,2.3,1.8,2.1],['雷駆','灰の執念'],'thunder_claw','storm_charge',16),
  'bat+rot_beast':cross('mire_moth','沼灯ガ','灯','support',[84,29,10,15,29,21],[8.4,2.4,1.4,1.9,3.7,1.9],['腐食嗅覚','夜目'],'crystal_ray','lantern_song',16),
  'dew_wing+dusk_owl':cross('moon_heron','月影サギ','月','support',[108,38,15,19,34,32],[9.2,2.8,1.7,2.4,4.4,2.7],['夜目','魔力感知'],'crystal_ray','dew_mend',18),
  'copper_badger+opal_shell':cross('bastion_bear','城砦グマ','砦','guardian',[174,22,36,40,12,13],[14.2,1.8,4.2,4.9,1.5,1.3],['頑健','機械装甲'],'iron_fang','shell_guard',20),
  'mire_moth+storm_ram':cross('aurora_lynx','極光ヤマネコ','光','speed',[134,33,39,24,28,43],[11.2,2.4,4.9,2.9,3,3.2],['雷駆','狩猟眼'],'thunder_claw','copper_rend',22),
  'crystal_rot+gobslime':cross('moss_stag','苔森の大鹿','苔','sustain',[152,41,20,31,38,21],[12.8,3,2.2,3.7,4.7,1.9],['再生','晶殻'],'crystal_ray','lantern_song',22),
  'bastion_bear+moon_heron':cross('lunar_kirin','月白の麒麟','麟','debuffer',[189,53,29,43,49,35],[14.7,3.2,3.1,4.5,5.5,2.7],['魔力感知','鉄壁'],'crystal_ray','dusk_call',30),
  'aurora_lynx+moss_stag':cross('dawn_drake','暁天竜','暁','attacker',[194,34,53,35,24,42],[15.1,2.7,5.8,4,2.7,3.1],['先駆け','威風堂々'],'ash_slash','storm_charge',30),
});

const HYBRIDS = Object.freeze({
  ...VALE_CROSSES,
  'goblin+slime': { id:'gobslime', name:'ゴブスライム', icon:'🟢', baseStats:{hp:58,mp:10,atk:13,def:9,mag:5,spd:8}, growth:{hp:6,mp:1,atk:2.2,def:1.6,mag:1,spd:.8}, traits:['ぷにぷにボディ','悪知恵'], skills:[{level:1,id:'body_attack'},{level:12,id:'dirty_trick'}] },
  'bat+thunder_beast': { id:'thunder_bat', name:'雷翼蝙蝠', icon:'🦇⚡', baseStats:{hp:66,mp:20,atk:16,def:10,mag:15,spd:24}, growth:{hp:6.4,mp:1.7,atk:2.2,def:1.4,mag:2.2,spd:1.8}, traits:['夜目','雷駆'], skills:[{level:1,id:'bite'},{level:18,id:'thunder_claw'}] },
  'ash_soldier+iron_hound': { id:'ash_hound', name:'灰鉄猟犬', icon:'🔥⚙️', baseStats:{hp:132,mp:14,atk:29,def:28,mag:8,spd:15}, growth:{hp:11.5,mp:1,atk:3.5,def:3.3,mag:1,spd:1.1}, traits:['灰の執念','機械装甲'], skills:[{level:1,id:'iron_fang'},{level:22,id:'ash_slash'}] },
  'crystal_bug+rot_beast': { id:'crystal_rot', name:'晶苔蟲', icon:'💎🌿', baseStats:{hp:118,mp:26,atk:18,def:25,mag:23,spd:10}, growth:{hp:10.2,mp:2,atk:2.2,def:3.1,mag:2.8,spd:.8}, traits:['晶殻','腐食嗅覚'], skills:[{level:1,id:'crystal_ray'},{level:24,id:'rot_bite'}] },
  ...PHASE12_SPECIAL_HYBRIDS,
  ...CP2_SPECIAL_HYBRIDS,
  ...REGIONAL_COMPANION_CROSSES,
});

for (const def of Object.values(HYBRIDS)) {
  if (!COMPANION_SPECIES[def.id]) COMPANION_SPECIES[def.id] = { ...def, type:'monster', roleName:COMPANION_ROLES[def.role]?.name||null, recruit:{baseChance:0}, hybrid:true };
}

export const BREEDING_RECIPES=Object.freeze(Object.entries(HYBRIDS).map(([pair,child])=>
  Object.freeze({parents:Object.freeze(pair.split('+')),child:child.id})));
const crossByParents=new Map(BREEDING_RECIPES.map(r=>[pairKey(...r.parents),r.child]));
export function breedingCostFor(a,b){return {...(regionalBreedingCost(a,b)||BREEDING_COST)};}
export function specialChild(a,b){return crossByParents.get(pairKey(a,b))||null;}
function pairKey(a,b){return [a,b].sort().join('+');}
export function breedingSpecies(parentA,parentB,rng=Math.random){
  if(!parentA||!parentB)return null;
  if(parentA===parentB)return parentA;
  return specialChild(parentA,parentB) || (rng()<.5?parentA:parentB);
}

function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
export function inheritTalent(a={},b={},rng=Math.random){
  const out={};
  for(const stat of ['hp','mp','atk','def','mag','spd']){
    const av=Number(a[stat])||1,bv=Number(b[stat])||1;
    const favored=rng()<.5?av:bv;
    const avg=(av+bv)/2;
    const base=favored*.65+avg*.35;
    const mutation=(rng()-.5)*.06;
    out[stat]=Math.round(clamp(base+mutation,.88,1.34)*1000)/1000;
  }
  return out;
}

export function inheritNature(a,b,rng=Math.random){
  const roll=rng();
  if(roll<.45&&COMPANION_NATURES[a])return a;
  if(roll<.90&&COMPANION_NATURES[b])return b;
  const ids=Object.keys(COMPANION_NATURES);return ids[Math.floor(rng()*ids.length)]||'balanced';
}

export function inheritRarity(a,b,rng=Math.random){
  const ai=Math.max(0,COMPANION_RARITY.indexOf(a)),bi=Math.max(0,COMPANION_RARITY.indexOf(b));
  const lo=Math.min(ai,bi),hi=Math.max(ai,bi);
  let idx=rng()<.70?lo:hi;
  if(rng()<.06)idx=Math.min(COMPANION_RARITY.length-1,idx+1);
  return COMPANION_RARITY[idx];
}

export function inheritTraits(parentA,parentB,childSpeciesId,rng=Math.random){
  const base=new Set(COMPANION_SPECIES[childSpeciesId]?.traits||[]);
  const pool=[...(parentA?.species?.traits||[]),...(parentA?.instance?.inheritedTraits||[]),...(parentB?.species?.traits||[]),...(parentB?.instance?.inheritedTraits||[])].filter(Boolean);
  const inherited=[];
  for(const trait of [...new Set(pool)]){
    if(base.has(trait)||inherited.includes(trait))continue;
    if(rng()<.35)inherited.push(trait);
    if(inherited.length>=2)break;
  }
  return inherited;
}

export function hybridSpeciesIds(){return Object.values(HYBRIDS).map(x=>x.id);}
