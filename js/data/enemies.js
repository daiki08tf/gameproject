import { REGIONAL_CHALLENGES } from './regionalChallenges.js';
/* ============================================================
   敵データ定義
   第1章は既存のまま。第2章以降は chapter metadata から
   normal/fast/tank/boss を自動生成。16章以降はmidbossも生成する。
   Enemy 2.0 E4 adds attacker/caster/trickster/support/rare identities.
   Enemy 2.0 E5 registers only the Ch1 Global Species pilot types.
   ============================================================ */
import { CHAPTER_SPECS, chapterMult } from './chapters.js';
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
import { REGIONAL_ENEMY_EXPANSION, REGIONAL_ENEMY_ROLES } from './regionalEnemies2.js';
import { OBSERVED_BRANCH_ECOLOGY, OBSERVED_BRANCH_ECOLOGY_ROLES } from './observedBranchEcology.js';
import { OBSERVED_BRANCHES } from './observedBranches.js';
import { materializeGlobalSpecies } from './globalEnemySpecies.js';
import { ENEMY_SCALING, chapterScaleMult } from './balance.js';

export function hpMult(num) { return chapterScaleMult(ENEMY_SCALING.HP_BASE_MULT, ENEMY_SCALING.HP_EARLY_RATE, ENEMY_SCALING.HP_LATE_RATE, ENEMY_SCALING.PIVOT_CHAPTER, num); }
export function atkMult(num) { return chapterScaleMult(ENEMY_SCALING.ATK_BASE_MULT, ENEMY_SCALING.ATK_EARLY_RATE, ENEMY_SCALING.ATK_LATE_RATE, ENEMY_SCALING.PIVOT_CHAPTER, num); }
export function defMult(num) { return chapterScaleMult(ENEMY_SCALING.DEF_BASE_MULT, ENEMY_SCALING.DEF_EARLY_RATE, ENEMY_SCALING.DEF_LATE_RATE, ENEMY_SCALING.PIVOT_CHAPTER, num); }
export function bossHpMult(num) { return chapterScaleMult(ENEMY_SCALING.BOSS_HP_BASE_MULT, ENEMY_SCALING.BOSS_HP_EARLY_RATE, ENEMY_SCALING.BOSS_HP_LATE_RATE, ENEMY_SCALING.PIVOT_CHAPTER, num); }
const NORMAL_BASE={hp:26,atk:6,def:2,speed:95,radius:15,color:'#c9505f',xp:6,gold:4};
const FAST_BASE={hp:14,atk:4,def:0,speed:180,radius:11,color:'#e0c94a',xp:5,gold:3};
const TANK_BASE={hp:70,atk:11,def:5,speed:62,radius:22,color:'#8a5cd6',xp:14,gold:8};
const ATTACKER_BASE={hp:22,atk:10,def:1,speed:108,radius:15,color:'#d85c44',xp:8,gold:5};
const CASTER_BASE={hp:18,atk:8,def:1,speed:102,radius:14,color:'#6f78d8',xp:9,gold:6};
const TRICKSTER_BASE={hp:20,atk:6,def:1,speed:145,radius:13,color:'#9a63c7',xp:8,gold:6};
const SUPPORT_BASE={hp:34,atk:4,def:4,speed:82,radius:16,color:'#65a878',xp:9,gold:7};
const RARE_BASE={hp:92,atk:15,def:7,speed:104,radius:23,color:'#d5a83d',xp:30,gold:24,rareIdentity:true};
const BOSS_BASE={hp:420,atk:16,def:8,speed:68,radius:34,color:'#e0553a',xp:120,gold:150,boss:true};
const MIDBOSS_BASE={hp:255,atk:14,def:7,speed:76,radius:28,color:'#d47748',xp:70,gold:65,boss:true};
const BRANCH_BASE={hp:150,atk:20,def:9,speed:70,radius:26,color:'#d68b3a',xp:40,gold:25,boss:true};
const E4_ROLE_BASES=Object.freeze({attacker:ATTACKER_BASE,caster:CASTER_BASE,trickster:TRICKSTER_BASE,support:SUPPORT_BASE,rare:RARE_BASE});
function scale(base,name,num,meta={}){const isBoss=!!base.boss;return{...base,...meta,name,hp:Math.round(base.hp*(isBoss?bossHpMult(num):hpMult(num))),atk:Math.round(base.atk*atkMult(num)),def:Math.round(base.def*defMult(num)),xp:Math.round(base.xp*chapterMult(num)),gold:Math.round(base.gold*chapterMult(num))};}
export const ENEMY_TYPES={grunt:scale(NORMAL_BASE,'ゴブリン',1),fast:scale(FAST_BASE,'コウモリ',1),tank:scale(TANK_BASE,'オーガ',1),boss_orcking:scale(BOSS_BASE,'オークキング',1),branch_goblin_chief:scale(BRANCH_BASE,'ゴブリンの頭目',1)};
export const ALL_CHAPTER_SPECS=[...CHAPTER_SPECS,...CHAPTER_EXPANSION_16_20,...CHAPTER_EXPANSION_21_25,...CHAPTER_EXPANSION_26_29,...CHAPTER_EXPANSION_30,...CHAPTER_EXPANSION_31,...CHAPTER_EXPANSION_32,...CHAPTER_EXPANSION_33,...CHAPTER_EXPANSION_34,...CHAPTER_EXPANSION_35,...CHAPTER_EXPANSION_36,...CHAPTER_EXPANSION_37_39,...CHAPTER_EXPANSION_40_41,...CHAPTER_EXPANSION_42_45,...CHAPTER_EXPANSION_46_48];
for(const ch of ALL_CHAPTER_SPECS){
 ENEMY_TYPES[`${ch.id}_normal`]=scale(NORMAL_BASE,ch.enemies.normal,ch.num,{role:'normal',chapterId:ch.id});
 ENEMY_TYPES[`${ch.id}_fast`]=scale(FAST_BASE,ch.enemies.fast,ch.num,{role:'fast',chapterId:ch.id});
 ENEMY_TYPES[`${ch.id}_tank`]=scale(TANK_BASE,ch.enemies.tank,ch.num,{role:'tank',chapterId:ch.id});
 ENEMY_TYPES[`${ch.id}_boss`]=scale(BOSS_BASE,ch.enemies.boss,ch.num,{role:'boss',chapterId:ch.id});
 if(ch.midboss)ENEMY_TYPES[`${ch.id}_midboss`]=scale(MIDBOSS_BASE,ch.midboss.enemyName,ch.num,{role:'boss',chapterId:ch.id});
 if(ch.branch)ENEMY_TYPES[`${ch.id}_branchboss`]=scale(BRANCH_BASE,ch.branch.enemyName,ch.num,{role:'boss',chapterId:ch.id});
}

// 外伝 獣径の番獣。Bossではなく「巣の主」として異様に育ったRare系統の魔物
// （boss:falseなので撃破後に勧誘できる）。RARE_BASEを約2.5体分に太らせた
// 素体をCh5相当でスケーリングし、rareIdentityで既存のRare昇格・行動・
// 撃破報酬・生態記録の仕組みへそのまま乗せる。
{
 const t=scale(RARE_BASE,'獣径の主・DENLORD',5,{role:'rare',chapterId:'gaiden_beasttrail',speciesId:'gaiden:beasttrail:denlord',regional:true,behaviorTags:['rare','threat'],rareIdentity:true});
 t.hp=Math.round(t.hp*2.4);t.atk=Math.round(t.atk*1.5);t.def=Math.round(t.def*1.6);t.xp=Math.round(t.xp*2.2);t.gold=Math.round(t.gold*2.4);
 ENEMY_TYPES.bt_denlord=t;
}

/* 外伝「潮径」の巣 — 淀みと甲殻の生態系（Ch6帯にアンカー）。
   tp_denlord は再生の主。Bossではなく番獣として勧誘可能。 */
{
 ENEMY_TYPES.tp_shambler=scale(NORMAL_BASE,'淀みの這い寄り',6,{role:'normal',chapterId:'gaiden_tidepath',regional:true});
 ENEMY_TYPES.tp_skimmer=scale(FAST_BASE,'飛沫駆け',6,{role:'fast',chapterId:'gaiden_tidepath',regional:true});
 ENEMY_TYPES.tp_bulwark=scale(TANK_BASE,'甲殻の壁獣',6,{role:'tank',chapterId:'gaiden_tidepath',regional:true});
 ENEMY_TYPES.tp_rare=scale(RARE_BASE,'真珠殻の古亀',6,{role:'rare',chapterId:'gaiden_tidepath',regional:true,rareIdentity:true});
 const t=scale(RARE_BASE,'潮径の主・TIDELORD',6,{role:'rare',chapterId:'gaiden_tidepath',speciesId:'gaiden:tidepath:denlord',regional:true,behaviorTags:['rare','threat'],rareIdentity:true});
 t.hp=Math.round(t.hp*2.6);t.atk=Math.round(t.atk*1.35);t.def=Math.round(t.def*1.9);t.xp=Math.round(t.xp*2.2);t.gold=Math.round(t.gold*2.4);
 ENEMY_TYPES.tp_denlord=t;
}

/* 外伝「灰径」の巣 — 葬いきれなかった亡者の群れ（Ch11帯にアンカー）。
   af_denlord は死地の主。同じくBossではなく勧誘可能。 */
{
 ENEMY_TYPES.af_revenant=scale(NORMAL_BASE,'灰の亡兵',11,{role:'normal',chapterId:'gaiden_ashfield',regional:true});
 ENEMY_TYPES.af_moth=scale(FAST_BASE,'煤羽の妖蛾',11,{role:'fast',chapterId:'gaiden_ashfield',regional:true});
 ENEMY_TYPES.af_rare=scale(RARE_BASE,'王墓の大蜘蛛',11,{role:'rare',chapterId:'gaiden_ashfield',regional:true,rareIdentity:true});
 const t=scale(RARE_BASE,'灰径の主・ASHLORD',11,{role:'rare',chapterId:'gaiden_ashfield',speciesId:'gaiden:ashfield:denlord',regional:true,behaviorTags:['rare','threat'],rareIdentity:true});
 t.hp=Math.round(t.hp*2.2);t.atk=Math.round(t.atk*1.75);t.def=Math.round(t.def*1.4);t.xp=Math.round(t.xp*2.2);t.gold=Math.round(t.gold*2.4);
 ENEMY_TYPES.af_denlord=t;
}

const STORY_REGION_NUMBERS=Object.freeze({ch1:1,...Object.fromEntries(ALL_CHAPTER_SPECS.map(ch=>[ch.id,ch.num]))});
for(const [chapterId,set] of Object.entries(REGIONAL_ENEMY_EXPANSION)){
 const num=STORY_REGION_NUMBERS[chapterId];
 if(!num)continue;
 for(const role of REGIONAL_ENEMY_ROLES){
  const def=set[role],base=E4_ROLE_BASES[role];
  if(!def||!base)continue;
  ENEMY_TYPES[`${chapterId}_${role}`]=scale(base,def.name,num,{
   role,chapterId,speciesId:`regional:${chapterId}:${role}`,regional:true,
   behaviorTags:[...(def.behaviorTags||[])],rareIdentity:role==='rare',
  });
 }
}

// Observed Branches M10 — each Branch gets its own regional Enemy 2.0
// identity (attacker/caster/trickster/support/rare) instead of silently
// inheriting its Prime Chapter's, plus a Branch-flavored Boss with a
// distinct stat silhouette (not a stat-identical reskin of the Prime boss).
// Stat scaling still reuses the Prime Chapter's own num via chapterMult/
// hpMult/atkMult/defMult/bossHpMult -- no new scaling authority.
const BRANCH_BOSS_NAMES=Object.freeze({
 'tree-sovereign-deep-green':'生存せし大樹霊',
 'deep-green-absence':'根無き森核・NULL CANOPY',
 'flame-king-volcano':'戴冠せし神王・EMBER THRONE',
 'mother-full-authority':'全権掌握せし監査体・SOLE AUDITOR',
 'unbroken-veil':'閉ざされ続けた鏡界王・UNBROKEN SOVEREIGN',
});
const BRANCH_BOSS_STAT_MODS=Object.freeze({
 'tree-sovereign-deep-green':{hp:1.15,speed:.85}, // entrenched ruler: tankier, slower
 'deep-green-absence':{speed:1.20,def:.85}, // unstable absence-core: faster, fragile
 'flame-king-volcano':{atk:1.10,def:1.10,hp:.95}, // armored aggressor: glass-cannon trade
 'mother-full-authority':{hp:1.10,def:1.15,speed:.90}, // total-authority automation: disciplined, slower, harder to break
 'unbroken-veil':{hp:1.05,def:1.20,speed:.85}, // never-opened guardian: entrenched, near-impervious, slow
});
for(const branch of OBSERVED_BRANCHES){
 const num=branch.primeRegionRef?.chapterNum;
 if(!num)continue;
 const set=OBSERVED_BRANCH_ECOLOGY[branch.id];
 if(set){
  for(const role of OBSERVED_BRANCH_ECOLOGY_ROLES){
   const def=set[role],base=E4_ROLE_BASES[role];
   if(!def||!base)continue;
   ENEMY_TYPES[`${branch.id}_${role}`]=scale(base,def.name,num,{
    role,branchId:branch.id,speciesId:`observedBranch:${branch.id}:${role}`,regional:true,observedBranch:true,
    behaviorTags:[...(def.behaviorTags||[])],rareIdentity:role==='rare',
   });
  }
 }
 const boss=scale(BOSS_BASE,BRANCH_BOSS_NAMES[branch.id]||branch.name,num,{role:'boss',branchId:branch.id,observedBranch:true});
 const mods=BRANCH_BOSS_STAT_MODS[branch.id];
 if(mods)for(const[stat,mult]of Object.entries(mods))if(boss[stat]!=null)boss[stat]=Math.round(boss[stat]*mult);
 ENEMY_TYPES[`${branch.id}_boss`]=boss;
}

Object.assign(ENEMY_TYPES.grunt,{role:'normal',chapterId:'ch1',speciesId:'regional:ch1:normal'});
Object.assign(ENEMY_TYPES.fast,{role:'fast',chapterId:'ch1',speciesId:'global:bat'});
Object.assign(ENEMY_TYPES.tank,{role:'tank',chapterId:'ch1',speciesId:'regional:ch1:tank'});

const CH1_GLOBAL_PILOT=Object.freeze([
 ['ch1_global_slime','slime','grunt'],
 ['ch1_global_goblin','goblin','ch1_attacker'],
 ['ch1_global_wolf','wolf','fast'],
]);
for(const [id,speciesId,anchorId] of CH1_GLOBAL_PILOT){
 const globalEnemy=materializeGlobalSpecies(speciesId,ENEMY_TYPES[anchorId]);
 if(globalEnemy)ENEMY_TYPES[id]={...globalEnemy,chapterId:'ch1',encounterPilot:true};
}

/* 隠し場所「獣径最深部」の番人 — Session 6 の隠しBoss。
   巣の主のさらに奥に居座る、相位を狂わせる古い番人。
   本物のBoss（勧誘不可）としてBOSS_BASEをCh6帯にスケーリングし、
   combat3BossEncounterのSPECIALプロファイルで段階制にする。 */
{
 const t=scale(BOSS_BASE,'相位の番人・DEEPLORD',6,{role:'boss',chapterId:'side_deepden'});
 t.hp=Math.round(t.hp*1.35);t.atk=Math.round(t.atk*1.15);t.def=Math.round(t.def*1.2);
 t.xp=Math.round(t.xp*1.6);t.gold=Math.round(t.gold*1.8);
 ENEMY_TYPES.sd_warden=t;
}

/* Session 7 — 探索地点・第二波の秘密Boss。
   fh_overseer: 炉心回廊を守る古代管理機構（機界帯スケーリング）。
   ur_sentinel: 未記録の座標で「記録されないこと」を守る番人
   （現行最深の隠しBoss。撃破報酬も探索報酬級に持ち上げる）。 */
{
 const t=scale(BOSS_BASE,'炉心の監督機・FORGEWARDEN',22,{role:'boss',chapterId:'side_forgeheart'});
 t.hp=Math.round(t.hp*1.40);t.atk=Math.round(t.atk*1.12);t.def=Math.round(t.def*1.25);
 t.xp=Math.round(t.xp*1.7);t.gold=Math.round(t.gold*1.9);
 ENEMY_TYPES.fh_overseer=t;
}
{
 const t=scale(BOSS_BASE,'記録の番人・UNWRITTEN',41,{role:'boss',chapterId:'side_unrecorded'});
 t.hp=Math.round(t.hp*1.45);t.atk=Math.round(t.atk*1.18);t.def=Math.round(t.def*1.22);
 t.xp=Math.round(t.xp*1.8);t.gold=Math.round(t.gold*2.0);
 ENEMY_TYPES.ur_sentinel=t;
}

const ARCHEON=ENEMY_TYPES.ch25_boss;
ENEMY_TYPES.raid_archeon={
 ...ARCHEON,
 name:'境界王アルケオン・零界再臨',
 hp:Math.round(ARCHEON.hp*1.8),
 atk:Math.round(ARCHEON.atk*1.25),
 def:Math.round(ARCHEON.def*1.15),
 xp:Math.round(ARCHEON.xp*1.6),
 gold:Math.round(ARCHEON.gold*1.6),
 boss:true,
 raid:true,
};

// Independent optional boss identities. No changes to any story enemy template.
export function refreshRegionalChallengeEnemies(){
 for(const def of REGIONAL_CHALLENGES){
 const base=ENEMY_TYPES[def.chapter===1?'boss_orcking':'ch'+def.chapter+'_boss'];
 const next={...base,name:def.bossName,boss:true,role:'boss',chapterId:'ch'+def.chapter,regionalChallengeBoss:true};
 for(const [key,mult] of Object.entries(def.stats))next[key]=Math.max(1,Math.round(base[key]*mult));
 ENEMY_TYPES[def.enemyType]=next;
 }
}
refreshRegionalChallengeEnemies();
