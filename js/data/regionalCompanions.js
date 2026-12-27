/* v6.5 — the three chapter trails have distinct, recruitable guardian
   identities. The original enemy types stay responsible for combat/drop
   tables. New identities get independent capture, research and breeding. */
import { regionalLootTheme } from './regionalLoot.js';
import { TRAIL_IDENTITIES, trailSanctum } from './trailSanctums.js';
import { chapterMult } from './chapters.js';
import { COMPANION_ROLES } from './phase12CompanionPack.js';

const KEYS=['hp','mp','atk','def','mag','spd'];
const vector=values=>Object.fromEntries(KEYS.map((k,i)=>[k,values[i]]));
const PROFILES={
  speed:{family:'beast',role:'speed',trait:'幻走',base:[35,13,11,7,9,16],growth:[4.8,1.2,1.7,1.0,1.3,1.5],skills:['bite','sonic','copper_rend']},
  sustain:{family:'spirit',role:'sustain',trait:'再生',base:[44,17,7,9,12,9],growth:[5.7,1.5,1.1,1.4,1.8,1.0],skills:['crystal_ray','slime_heal','dew_mend']},
  guardian:{family:'beast',role:'guardian',trait:'頑健',base:[62,10,12,14,6,7],growth:[7.2,1.0,1.9,2.0,.8,.8],skills:['body_attack','shell_guard','iron_fang']},
  attacker:{family:'beast',role:'attacker',trait:'狩猟眼',base:[48,11,17,8,6,12],growth:[6.0,1.0,2.5,1.2,.9,1.1],skills:['bite','dirty_trick','storm_charge']},
  breaker:{family:'construct',role:'breaker',trait:'晶殻',base:[56,12,16,13,7,8],growth:[6.5,1.1,2.4,1.8,1.0,.9],skills:['iron_fang','shell_guard','copper_rend']},
  support:{family:'spirit',role:'support',trait:'魔力感知',base:[42,20,7,8,15,11],growth:[5.4,1.8,1.0,1.3,2.2,1.1],skills:['crystal_ray','sonic','lantern_song']},
  debuffer:{family:'spirit',role:'debuffer',trait:'先駆け',base:[40,18,9,8,14,13],growth:[5.2,1.6,1.2,1.2,2.0,1.3],skills:['crystal_ray','dusk_call','sonic']},
};
const ROUTES=[
  {id:'brook',label:'浅瀬',chance:.30,variantChance:.12,minRarity:'rare'},
  {id:'ridge',label:'険路',chance:.24,variantChance:.15,minRarity:'rare'},
  {id:'sanctum',label:'秘境',chance:.18,variantChance:.18,minRarity:'epic'},
];
export const REGIONAL_VARIANT=Object.freeze({id:'silverMark',label:'銀紋個体',trait:'銀紋の加護',captureBonus:.08,hpMult:1.1,atkMult:1.05});
export const REGIONAL_TRAIT_EFFECTS=Object.freeze({
  '銀紋の加護':{kind:'physicalMitigation',power:.10,desc:'通常攻撃の被ダメージ -10%'},
});
const round2=x=>Math.round(x*100)/100;
function makeStats(n,profile,scale){
  const curve=1+(n-1)*.11+Math.max(0,n-10)*.035;
  const slopes=[.34,.04,.12,.09,.08,.05];
  return {baseStats:vector(profile.base.map(x=>Math.round(x*curve*scale))),
    growth:vector(profile.growth.map((x,i)=>round2((x+slopes[i]*(n-1))*scale)))};
}
function makeSpecies(n,id,name,profile,scale,extra){
  return {id,name,type:'monster',family:profile.family,regionId:'ch'+n,regionName:'第'+n+'章',
    icon:'◆',role:profile.role,roleName:COMPANION_ROLES[profile.role].name,
    ...makeStats(n,profile,scale),traits:[profile.trait],
    skills:profile.skills.map((id,i)=>({id,level:[1,8+Math.floor(n/5),18+Math.floor(n/4)][i]})),...extra};
}
function build(n){
  const theme=regionalLootTheme(n),trail=TRAIL_IDENTITIES[(n-1)%TRAIL_IDENTITIES.length],site=trailSanctum(n);
  const profiles=[PROFILES[n%2?'sustain':'speed'],PROFILES[n%3===0?'breaker':'attacker'],PROFILES[site.material==='ore'?'guardian':site.material==='hide'?'speed':'support']];
  const names=[theme+'・'+trail[2],theme+'・'+trail[3],site.foe];
  const wild=ROUTES.map((route,i)=>{
    const id='ch'+n+'_trail_'+route.id;
    return makeSpecies(n,id,names[i],profiles[i],[.96,1.03,1.12][i],{
      enemyType:id,regionName:'第'+n+'章・'+(route.id==='sanctum'?site.label:route.label),
      recruit:{baseChance:route.chance},regionalTrail:{chapter:n,pathId:route.id,...route},
      ...(profiles[i].role==='speed'?{field:['soar']}:{}),
    });
  });
  const hybrids=[
    makeSpecies(n,'ch'+n+'_trail_cross',theme+'の双脈獣',PROFILES[n%2?'debuffer':'breaker'],1.10,{hybrid:true,recruit:{baseChance:0},regionalHybrid:{chapter:n,tier:1}}),
    makeSpecies(n,'ch'+n+'_trail_ascendant',theme+'の霊守獣',PROFILES[n%3===0?'guardian':n%3===1?'support':'attacker'],1.20,{hybrid:true,recruit:{baseChance:0},regionalHybrid:{chapter:n,tier:2}}),
  ];
  const recipes=[
    {parents:[wild[0].id,wild[1].id],child:hybrids[0],cost:{gold:Math.min(12000,Math.round(400*chapterMult(n))),manastone:4+Math.floor((n-1)/16)}},
    {parents:[hybrids[0].id,wild[2].id],child:hybrids[1],cost:{gold:Math.min(12000,Math.round(850*chapterMult(n))),manastone:7+Math.floor((n-1)/16)}},
  ];
  return {chapter:n,wild,hybrids,recipes};
}
export const REGIONAL_COMPANION_REGIONS=Object.freeze(Array.from({length:48},(_,i)=>build(i+1)));
export const REGIONAL_WILD_SPECIES=Object.freeze(Object.fromEntries(REGIONAL_COMPANION_REGIONS.flatMap(r=>r.wild.map(s=>[s.id,s]))));
export const REGIONAL_COMPANION_CROSSES=Object.freeze(Object.fromEntries(REGIONAL_COMPANION_REGIONS.flatMap(r=>r.recipes.map(x=>[[...x.parents].sort().join('+'),x.child]))));
const regionalCosts=new Map(REGIONAL_COMPANION_REGIONS.flatMap(r=>r.recipes.map(x=>[[...x.parents].sort().join('+'),x.cost])));
export function regionalCompanionRegion(chapter){
  return Number.isInteger(chapter)?REGIONAL_COMPANION_REGIONS[chapter-1]||null:null;
}
export function regionalTrailSpecies(chapter,path){
  return regionalCompanionRegion(chapter)?.wild.find(s=>s.regionalTrail.pathId===path)||null;
}
export function regionalBreedingCost(a,b){
  return regionalCosts.get([a,b].sort().join('+'))||null;
}
// A separate Codex observation identity; combat, loot, old recruit and the
// old global Codex denominator continue to use the original enemy type.
export function regionalTrailCodexEnemy(enemy){
  const species=REGIONAL_WILD_SPECIES[enemy?.regionalTrailSpeciesId];
  if(!species)return null;
  return {type:species.enemyType,name:species.name,rank:'rare',rareIdentity:true,level:enemy.level||enemy.baseLevel||1};
}
