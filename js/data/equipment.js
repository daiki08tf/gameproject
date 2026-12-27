/* ============================================================
   装備データ定義
   ============================================================ */
import { CHAPTER_SPECS, ACCESSORY_ARCHETYPES, EFFECTS, chapterMult, gearStatMult } from './chapters.js';
import { CHAPTER_EXPANSION_16_20 } from './chapters16to20.js';
import { CHAPTER_EXPANSION_21_25 } from './chapters21to25.js';
import { CHAPTER_EXPANSION_26_29 } from './chapters26to29.js';
import { CHAPTER_EXPANSION_30 } from './chapters30.js';
import { CHAPTER_EXPANSION_31 } from './chapters31.js';
import { CHAPTER_EXPANSION_32 } from './chapters32.js';
import { CHAPTER_EXPANSION_33 } from './chapters33.js';
import { CHAPTER_EXPANSION_34 } from './chapters34.js';
import { CHAPTER_EXPANSION_35 } from './chapters35.js';
import { CHAPTER_EXPANSION_36 } from './chapters36.js';
import { CHAPTER_EXPANSION_37_39 } from './chapters37to39.js';
import { CHAPTER_EXPANSION_40_41 } from './chapters40to41.js';
import { CHAPTER_EXPANSION_42_45 } from './chapters42to45.js';
import { CHAPTER_EXPANSION_46_48 } from './chapters46to48.js';
import { EQUIPMENT_LAYER } from './balance.js';
import { WEAPON_TYPES } from './weaponTypes.js';
import { WEAPON_CODEX_ITEMS, BOSS_WEAPON_ITEMS } from './weapons.js';
import { BOUNTY_UNIQUES, bountyUniqueById } from './uniqueEquipment.js';
import { HUNT_UNIQUES, huntUniqueById } from './huntUniques.js';
import { SET_EQUIPMENT } from './equipment3Sets.js';
import { CP3_REWARDS } from './contentPackIIIB.js';
import { OBSERVED_BRANCH_EQUIPMENT } from './observedBranchEquipment.js';
import { buildRegionalLootItems } from './regionalLoot.js';
import { REGIONAL_CHALLENGE_EQUIPMENT } from './regionalChallenges.js';
import { REGIONAL_DEVELOPMENT_EQUIPMENT } from './regionalDevelopment.js';
import { OBSERVED_BRANCH_EQUIPMENT_II } from './observedBranchEquipmentII.js';

export const RARITY={normal:{label:'ノーマル',color:'#b9c0cc',mult:EQUIPMENT_LAYER.RARITY_MULT.normal},rare:{label:'レア',color:'#4ac2e8',mult:EQUIPMENT_LAYER.RARITY_MULT.rare},epic:{label:'エピック',color:'#b06ef2',mult:EQUIPMENT_LAYER.RARITY_MULT.epic},legendary:{label:'レジェンド',color:'#f2c94c',mult:EQUIPMENT_LAYER.RARITY_MULT.legendary},mythic:{label:'神話',color:'#ff6ec7',mult:EQUIPMENT_LAYER.RARITY_MULT.mythic},relic:{label:'遺物',color:'#8be8c8',mult:EQUIPMENT_LAYER.RARITY_MULT.relic},primordial:{label:'原初',color:'#ffd9a0',mult:EQUIPMENT_LAYER.RARITY_MULT.primordial}};
export const RARITY_ORDER=Object.keys(RARITY);export function rarityIndex(rarity){return RARITY_ORDER.indexOf(rarity)}export{WEAPON_TYPES};
const AFFINITY_BONUS=EQUIPMENT_LAYER.WEAPON_AFFINITY_BONUS;export const WEAPON_MASTERY_THRESHOLD=EQUIPMENT_LAYER.WEAPON_MASTERY_KILLS_REQUIRED;
const BASE_POWER=EQUIPMENT_LAYER.BASE_POWER,SLOT_TEMPLATE={shield:{def:1,hp:1.5},head:{def:.6,mag:.5,mp:1},body:{def:1,hp:2}};
function roundStats(stats){const out={};for(const k in stats)out[k]=Math.round(stats[k]*10)/10;return out;}
const RAW_ITEMS=[
{id:'wp_sword_n',name:'鉄の剣',slot:'weapon',weaponType:'sword',rarity:'normal',stats:{atk:4}},{id:'wp_sword_r',name:'業物の剣',slot:'weapon',weaponType:'sword',rarity:'rare',stats:{atk:4,crit:2}},{id:'wp_sword_e',name:'竜牙の剣',slot:'weapon',weaponType:'sword',rarity:'epic',stats:{atk:4,crit:2,spd:1}},{id:'wp_sword_l',name:'英雄の剣',slot:'weapon',weaponType:'sword',rarity:'legendary',stats:{atk:5,crit:2,mag:2}},
{id:'sh_wood_n',name:'木の盾',slot:'shield',rarity:'normal',stats:{def:4}},{id:'sh_iron_r',name:'鉄の盾',slot:'shield',rarity:'rare',stats:{def:4,hp:6}},{id:'sh_tower_e',name:'守護の大盾',slot:'shield',rarity:'epic',stats:{def:5,hp:8}},{id:'sh_aegis_l',name:'聖盾イージス',slot:'shield',rarity:'legendary',stats:{def:6,hp:12,mag:2}},
{id:'hd_cap_n',name:'革の帽子',slot:'head',rarity:'normal',stats:{def:2,mp:3}},{id:'hd_helm_r',name:'鋼鉄の兜',slot:'head',rarity:'rare',stats:{def:3,hp:4}},{id:'hd_circlet_e',name:'賢者の輪冠',slot:'head',rarity:'epic',stats:{mag:4,mp:6}},{id:'hd_crown_l',name:'王者の冠',slot:'head',rarity:'legendary',stats:{atk:2,def:2,mag:2,mp:6}},
{id:'bd_cloth_n',name:'布の服',slot:'body',rarity:'normal',stats:{def:3,mp:2}},{id:'bd_leather_r',name:'革鎧',slot:'body',rarity:'rare',stats:{def:4,hp:6}},{id:'bd_plate_e',name:'重鎧',slot:'body',rarity:'epic',stats:{def:6,hp:10}},{id:'bd_dragon_l',name:'竜鱗の鎧',slot:'body',rarity:'legendary',stats:{def:7,hp:16,mag:2}},
{id:'ac_ring_n',name:'力の指輪',slot:'accessory',rarity:'normal',stats:{atk:2}},{id:'ac_amulet_r',name:'守りのお守り',slot:'accessory',rarity:'rare',stats:{def:2,hp:4}},{id:'ac_charm_e',name:'幸運のお守り',slot:'accessory',rarity:'epic',stats:{crit:4,spd:2}},{id:'ac_relic_l',name:'古の秘宝',slot:'accessory',rarity:'legendary',stats:{atk:3,mag:3,crit:3}},{id:'ac_valley_e',name:'隠し谷の指輪',slot:'accessory',rarity:'epic',stats:{atk:3,def:3,hp:8}}];
const ITEMS=new Map();for(const raw of RAW_ITEMS){const mult=RARITY[raw.rarity].mult,stats={};for(const k in raw.stats)stats[k]=Math.round(raw.stats[k]*mult*10)/10;ITEMS.set(raw.id,{...raw,stats});}
function makeWeaponStats(weaponType,rarity,chapterNum){const wt=WEAPON_TYPES[weaponType],power=BASE_POWER.weapon*RARITY[rarity].mult,stats={};for(const k of['atk','mag','spd','crit'])stats[k]=wt[k]*power*gearStatMult(k,chapterNum);return roundStats(stats);}
function makeSlotStats(slot,rarity,chapterNum){const tmpl=SLOT_TEMPLATE[slot],power=BASE_POWER[slot]*RARITY[rarity].mult,stats={};for(const k in tmpl)stats[k]=tmpl[k]*power*gearStatMult(k,chapterNum);return roundStats(stats);}
function makeAccessoryStats(archetype,rarity,chapterNum){const tmpl=ACCESSORY_ARCHETYPES[archetype],power=BASE_POWER.accessory*RARITY[rarity].mult,stats={};for(const k in tmpl)stats[k]=tmpl[k]*power*gearStatMult(k,chapterNum);return roundStats(stats);}
const EQUIPMENT_CHAPTER_SPECS=[...CHAPTER_SPECS,...CHAPTER_EXPANSION_16_20,...CHAPTER_EXPANSION_21_25,...CHAPTER_EXPANSION_26_29,...CHAPTER_EXPANSION_30,...CHAPTER_EXPANSION_31,...CHAPTER_EXPANSION_32,...CHAPTER_EXPANSION_33,...CHAPTER_EXPANSION_34,...CHAPTER_EXPANSION_35,...CHAPTER_EXPANSION_36,...CHAPTER_EXPANSION_37_39,...CHAPTER_EXPANSION_40_41,...CHAPTER_EXPANSION_42_45,...CHAPTER_EXPANSION_46_48];
for(const ch of EQUIPMENT_CHAPTER_SPECS){const it=ch.items,rarity=ch.final?'mythic':'legendary',namedRarity=rarity;ITEMS.set(`${ch.id}_weapon`,{id:`${ch.id}_weapon`,name:it.weapon,slot:'weapon',weaponType:ch.weaponType,rarity:'rare',stats:makeWeaponStats(ch.weaponType,'rare',ch.num)});ITEMS.set(`${ch.id}_shield`,{id:`${ch.id}_shield`,name:it.shield,slot:'shield',rarity:'rare',stats:makeSlotStats('shield','rare',ch.num)});ITEMS.set(`${ch.id}_head`,{id:`${ch.id}_head`,name:it.head,slot:'head',rarity:'rare',stats:makeSlotStats('head','rare',ch.num)});ITEMS.set(`${ch.id}_body`,{id:`${ch.id}_body`,name:it.body,slot:'body',rarity:'rare',stats:makeSlotStats('body','rare',ch.num)});ITEMS.set(`${ch.id}_accessory`,{id:`${ch.id}_accessory`,name:it.accessory,slot:'accessory',rarity:'rare',stats:makeAccessoryStats(it.accessoryArchetype,'rare',ch.num)});ITEMS.set(`${ch.id}_weapon_epic`,{id:`${ch.id}_weapon_epic`,name:it.weaponEpic,slot:'weapon',weaponType:ch.weaponType,rarity:'epic',stats:makeWeaponStats(ch.weaponType,'epic',ch.num)});const buildNamed=(spec,id)=>{const slot=spec.slot,baseStats=slot==='weapon'?makeWeaponStats(ch.weaponType,namedRarity,ch.num):slot==='accessory'?makeAccessoryStats(it.accessoryArchetype,namedRarity,ch.num):makeSlotStats(slot,namedRarity,ch.num);return{id,name:spec.name,slot,weaponType:slot==='weapon'?ch.weaponType:undefined,rarity:namedRarity,stats:baseStats,effects:[EFFECTS[spec.effect]]};};ITEMS.set(`${ch.id}_named_${it.named.slot}`,buildNamed(it.named,`${ch.id}_named_${it.named.slot}`));if(it.named2)ITEMS.set(`${ch.id}_named2_${it.named2.slot}`,buildNamed(it.named2,`${ch.id}_named2_${it.named2.slot}`));if(ch.branch){const branchRarity=ch.final?'legendary':'epic';ITEMS.set(`${ch.id}_branch`,{id:`${ch.id}_branch`,name:ch.branch.itemName,slot:'accessory',rarity:branchRarity,stats:makeAccessoryStats(it.accessoryArchetype,branchRarity,ch.num)});}}
for(const w of WEAPON_CODEX_ITEMS)ITEMS.set(w.id,w);for(const w of BOSS_WEAPON_ITEMS)ITEMS.set(w.id,w);for(const item of SET_EQUIPMENT)ITEMS.set(item.id,item);for(const item of CP3_REWARDS)ITEMS.set(item.id,item);for(const item of OBSERVED_BRANCH_EQUIPMENT)ITEMS.set(item.id,item);for(const item of OBSERVED_BRANCH_EQUIPMENT_II)ITEMS.set(item.id,item);
// Additional chapter-local target farms; never insert them into the old random tables.
for(const item of buildRegionalLootItems([{num:1,weaponType:'sword'},...EQUIPMENT_CHAPTER_SPECS]))ITEMS.set(item.id,item);
for(const item of REGIONAL_CHALLENGE_EQUIPMENT)ITEMS.set(item.id,item);
for(const item of REGIONAL_DEVELOPMENT_EQUIPMENT)ITEMS.set(item.id,item);
export function baseItemId(id){if(typeof id!=='string')return id;const i=id.indexOf('#');return i===-1?id:id.slice(0,i);}export function getItem(id){const base=baseItemId(id);return ITEMS.get(base)||bountyUniqueById(base)||huntUniqueById(base);}export function allItems(){return[...ITEMS.values(),...BOUNTY_UNIQUES,...HUNT_UNIQUES]}export function itemsBySlot(slot){return allItems().filter(i=>i.slot===slot)}
export function powerScore(item){if(!item)return 0;const w={hp:.5,mp:.5,atk:2,def:2,mag:2,spd:1.5,crit:1.5};let s=0;for(const k in item.stats)s+=(item.stats[k]||0)*(w[k]||1);if(item.effects&&item.effects.length)s+=15*item.effects.length;return s;}
export function weaponAffinityBonus(weaponItem,jobWeaponType){if(!weaponItem||!weaponItem.weaponType||weaponItem.weaponType!==jobWeaponType)return null;const wt=WEAPON_TYPES[weaponItem.weaponType];return{stat:wt.affinityStat,mult:1+AFFINITY_BONUS};}
export const SLOTS=['weapon','shield','head','body','accessory1','accessory2'];export function slotsForEnhanceLevel(level){const[t1,t2,t3]=EQUIPMENT_LAYER.RUNE_SLOT_LEVEL_THRESHOLDS;if(level>=t3)return 4;if(level>=t2)return 3;if(level>=t1)return 2;return 1;}