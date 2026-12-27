/* ============================================================
   ステージ／章データ定義
   第1章は既存のまま。第2〜15章は標準5ステージ構成、
   第16章以降は8ステージ＋隠し道（中Bossあり）で展開する。
   ============================================================ */
import { trailSanctum, TRAIL_IDENTITIES } from './trailSanctums.js';
import { regionalChallengeDef, buildRegionalChallengeStage } from './regionalChallenges.js';
import { CHAPTER_SPECS, chapterMult, CHAPTER_REGION_TAGS } from './chapters.js';
import { CHAPTER_EXPANSION_16_20, CHAPTER_EXPANSION_REGION_TAGS } from './chapters16to20.js';
import { CHAPTER_EXPANSION_21_25, CHAPTER_EXPANSION_REGION_TAGS_21_25 } from './chapters21to25.js';
import { CHAPTER_EXPANSION_26_29, CHAPTER_EXPANSION_REGION_TAGS_26_29 } from './chapters26to29.js';
import { CHAPTER_EXPANSION_30, CHAPTER_EXPANSION_REGION_TAGS_30 } from './chapters30.js';
import { CHAPTER_EXPANSION_31, CHAPTER_EXPANSION_REGION_TAGS_31 } from './chapters31.js';
import { CHAPTER_EXPANSION_32, CHAPTER_EXPANSION_REGION_TAGS_32 } from './chapters32.js';
import { CHAPTER_EXPANSION_33, CHAPTER_EXPANSION_REGION_TAGS_33 } from './chapters33.js';
import { CHAPTER_EXPANSION_34, CHAPTER_EXPANSION_REGION_TAGS_34 } from './chapters34.js';
import { CHAPTER_EXPANSION_35, CHAPTER_EXPANSION_REGION_TAGS_35 } from './chapters35.js';
import { CHAPTER_EXPANSION_36, CHAPTER_EXPANSION_REGION_TAGS_36 } from './chapters36.js';
import { CHAPTER_EXPANSION_37_39, CHAPTER_EXPANSION_REGION_TAGS_37_39 } from './chapters37to39.js';
import { CHAPTER_EXPANSION_40_41, CHAPTER_EXPANSION_REGION_TAGS_40_41 } from './chapters40to41.js';
import { CHAPTER_EXPANSION_42_45, CHAPTER_EXPANSION_REGION_TAGS_42_45 } from './chapters42to45.js';
import { CHAPTER_EXPANSION_46_48, CHAPTER_EXPANSION_REGION_TAGS_46_48 } from './chapters46to48.js';
import { regionProfileForChapter } from './regionsPhase9.js';
import { buildAbyssStage } from './abyss.js';
import { buildSecretRealmStage } from './secretRealms.js';
import { buildRaidStage } from './raidBosses.js';
import { buildObservedBranchStage } from './observedBranchStages.js';
import { buildRiftStage } from './riftStages.js';
import { BEAST_TRAIL_CHAPTER } from './beastTrail.js';
import { TIDEPATH_CHAPTER } from './gaidenTidepath.js';
import { ASHFIELD_CHAPTER } from './gaidenAshfield.js';
import { SIDE_LOCATION_CHAPTERS } from './sideLocations.js';
import { SIDE_LOCATION_CHAPTERS_2 } from './sideLocations2.js';
import { SESSION8_LOCATION_CHAPTERS } from './session8Locations.js';

const CHAPTER_1 = {
  id: 'ch1', num: 1, name: '第1章 はじまりの平原', stages: [
    { id: '1-1', name: '平原の入口', recLevel: 1, waves: [{ type: 'grunt', count: 5, interval: 1.4 }], rewards: { gold: 30, exp: 20 }, firstClear: { itemId: 'wp_sword_n' }, dropTable: [{ itemId: 'ac_ring_n', weight: 1 }] },
    { id: '1-2', name: '風吹く丘', recLevel: 2, waves: [{ type: 'grunt', count: 4, interval: 1.2 }, { type: 'fast', count: 3, interval: 1.0 }], rewards: { gold: 45, exp: 32 }, firstClear: { itemId: 'sh_wood_n' }, dropTable: [{ itemId: 'hd_cap_n', weight: 1 }] },
    { id: '1-3', name: '洞窟の入り口', recLevel: 4, waves: [{ type: 'fast', count: 5, interval: 0.9 }, { type: 'tank', count: 2, interval: 2.0 }], rewards: { gold: 60, exp: 46 }, firstClear: { itemId: 'bd_cloth_n' }, dropTable: [{ itemId: 'wp_sword_r', weight: 1 }, { itemId: 'ac_amulet_r', weight: 1 }] },
    { id: '1-4', name: '魔物の巣窟', recLevel: 6, waves: [{ type: 'grunt', count: 5, interval: 1.0 }, { type: 'fast', count: 5, interval: 0.8 }, { type: 'tank', count: 3, interval: 1.8 }], rewards: { gold: 90, exp: 70 }, firstClear: { itemId: 'sh_iron_r' }, dropTable: [{ itemId: 'hd_helm_r', weight: 1 }, { itemId: 'bd_leather_r', weight: 1 }] },
    { id: '1-5', name: 'オークキングの城', recLevel: 8, boss: true, waves: [{ type: 'grunt', count: 4, interval: 1.2 }, { type: 'boss_orcking', count: 1, interval: 0 }], rewards: { gold: 200, exp: 150 }, firstClear: { itemId: 'wp_sword_e' }, dropTable: [{ itemId: 'ac_charm_e', weight: 1 }, { itemId: 'bd_plate_e', weight: 1 }, { itemId: 'rune_effect_counter', weight: 1 }] },
    { id: '1-B', name: '隠し谷（ゴブリンの頭目）', recLevel: 5, branch: true, requires: '1-3', waves: [{ type: 'grunt', count: 3, interval: 1.2 }, { type: 'branch_goblin_chief', count: 1, interval: 0 }], rewards: { gold: 70, exp: 55 }, firstClear: { itemId: 'ac_valley_e' }, dropTable: [] },
  ],
};
const STAGE_NAMES = ['入口', '奥地', '深部', '最深部'];
function scaleReward(base,mult){return{gold:Math.round(base.gold*mult),exp:Math.round(base.exp*mult)}}
function levelAt(ch,t){return Math.round(ch.recLevel[0]+(ch.recLevel[1]-ch.recLevel[0])*t)}

function buildChapter(ch) { const mult=chapterMult(ch.num),normalId=`${ch.id}_normal`,fastId=`${ch.id}_fast`,tankId=`${ch.id}_tank`,bossId=`${ch.id}_boss`; const rewardBase=[{gold:30,exp:20},{gold:45,exp:32},{gold:60,exp:46},{gold:90,exp:70}]; const stages=[
 {id:`${ch.num}-1`,name:`${ch.name}の${STAGE_NAMES[0]}`,recLevel:ch.recLevel[0],waves:[{type:normalId,count:5,interval:1.4}],rewards:scaleReward(rewardBase[0],mult),dropTable:[{itemId:`${ch.id}_accessory`,weight:1}]},
 {id:`${ch.num}-2`,name:`${ch.name}の${STAGE_NAMES[1]}`,recLevel:levelAt(ch,.25),waves:[{type:normalId,count:4,interval:1.2},{type:fastId,count:3,interval:1}],rewards:scaleReward(rewardBase[1],mult),dropTable:[{itemId:`${ch.id}_shield`,weight:1}]},
 {id:`${ch.num}-3`,name:`${ch.name}の${STAGE_NAMES[2]}`,recLevel:levelAt(ch,.5),waves:[{type:fastId,count:5,interval:.9},{type:tankId,count:2,interval:2}],rewards:scaleReward(rewardBase[2],mult),dropTable:[{itemId:`${ch.id}_weapon`,weight:1},{itemId:`${ch.id}_head`,weight:1}]},
 {id:`${ch.num}-4`,name:`${ch.name}の${STAGE_NAMES[3]}`,recLevel:levelAt(ch,.75),checkpoint:true,waves:[{type:normalId,count:5,interval:1},{type:fastId,count:5,interval:.8},{type:tankId,count:3,interval:1.8}],rewards:scaleReward(rewardBase[3],mult),dropTable:[{itemId:`${ch.id}_body`,weight:1},{itemId:`${ch.id}_accessory`,weight:1}]},
 {id:`${ch.num}-5`,name:`${ch.name}：${ch.enemies.boss}`,recLevel:ch.recLevel[1],boss:true,waves:[{type:normalId,count:4,interval:1.2},{type:bossId,count:1,interval:0}],rewards:scaleReward({gold:200,exp:150},mult),firstClear:{itemId:`${ch.id}_weapon_epic`},dropTable:[{itemId:`${ch.id}_named_${ch.items.named.slot}`,weight:1},{itemId:`rune_effect_${ch.items.named.effect}`,weight:1}].concat(ch.items.named2?[{itemId:`${ch.id}_named2_${ch.items.named2.slot}`,weight:1},{itemId:`rune_effect_${ch.items.named2.effect}`,weight:1}]:[])}]; if(ch.branch)stages.push({id:`${ch.num}-B`,name:`${ch.name}：隠し道（${ch.branch.enemyName}）`,recLevel:levelAt(ch,.5),branch:true,requires:`${ch.num}-3`,waves:[{type:normalId,count:3,interval:1.2},{type:`${ch.id}_branchboss`,count:1,interval:0}],rewards:scaleReward({gold:70,exp:55},mult),firstClear:{itemId:`${ch.id}_branch`},dropTable:[]}); return{id:ch.id,num:ch.num,name:`第${ch.num}章 ${ch.name}`,stages}; }

function buildExpandedChapter(ch){
  const mult=chapterMult(ch.num),normal=`${ch.id}_normal`,fast=`${ch.id}_fast`,tank=`${ch.id}_tank`,mid=`${ch.id}_midboss`,boss=`${ch.id}_boss`,n=ch.stageNames;
  const namedDrops=[{itemId:`${ch.id}_named_${ch.items.named.slot}`,weight:1}].concat(ch.items.named2?[{itemId:`${ch.id}_named2_${ch.items.named2.slot}`,weight:1}]:[]);
  const stages=[
    {id:`${ch.num}-1`,name:n[0],recLevel:ch.recLevel[0],waves:[{type:normal,count:6,interval:1}],rewards:scaleReward({gold:110,exp:90},mult),dropTable:[{itemId:`${ch.id}_accessory`,weight:1}]},
    {id:`${ch.num}-2`,name:n[1],recLevel:levelAt(ch,.12),waves:[{type:normal,count:4,interval:1},{type:fast,count:3,interval:.8}],rewards:scaleReward({gold:125,exp:105},mult),dropTable:[{itemId:`${ch.id}_shield`,weight:1}]},
    {id:`${ch.num}-3`,name:n[2],recLevel:levelAt(ch,.25),waves:[{type:normal,count:3,interval:1},{type:fast,count:4,interval:.8},{type:tank,count:2,interval:1.5}],rewards:scaleReward({gold:140,exp:120},mult),dropTable:[{itemId:`${ch.id}_weapon`,weight:1},{itemId:`${ch.id}_head`,weight:1}]},
    {id:`${ch.num}-4`,name:`${n[3]}：${ch.midboss.enemyName}`,recLevel:levelAt(ch,.40),midBoss:true,waves:[{type:normal,count:3,interval:1},{type:mid,count:1,interval:0}],rewards:scaleReward({gold:190,exp:165},mult),firstClear:{itemId:`${ch.id}_weapon_epic`},dropTable:[{itemId:`${ch.id}_head`,weight:1},{itemId:`${ch.id}_body`,weight:1}]},
    {id:`${ch.num}-5`,name:n[4],recLevel:levelAt(ch,.52),waves:[{type:normal,count:4,interval:1},{type:tank,count:3,interval:1.4}],rewards:scaleReward({gold:155,exp:135},mult),dropTable:[{itemId:`${ch.id}_body`,weight:1},{itemId:`${ch.id}_accessory`,weight:1}]},
    {id:`${ch.num}-6`,name:n[5],recLevel:levelAt(ch,.66),waves:[{type:fast,count:4,interval:.8},{type:normal,count:3,interval:1},{type:tank,count:2,interval:1.4}],rewards:scaleReward({gold:170,exp:150},mult),dropTable:[{itemId:`${ch.id}_weapon`,weight:1},{itemId:`${ch.id}_shield`,weight:1}]},
    {id:`${ch.num}-7`,name:n[6],recLevel:levelAt(ch,.82),checkpoint:true,waves:[{type:normal,count:4,interval:1},{type:fast,count:3,interval:.8},{type:tank,count:3,interval:1.4}],rewards:scaleReward({gold:190,exp:170},mult),dropTable:[{itemId:`${ch.id}_head`,weight:1},{itemId:`${ch.id}_body`,weight:1},{itemId:`${ch.id}_accessory`,weight:1}]},
    {id:`${ch.num}-8`,name:`${ch.name}：${ch.enemies.boss}`,recLevel:ch.recLevel[1],boss:true,waves:[{type:normal,count:3,interval:1},{type:tank,count:1,interval:1.4},{type:boss,count:1,interval:0}],rewards:scaleReward({gold:280,exp:240},mult),dropTable:namedDrops},
  ];
  if(ch.branch)stages.push({id:`${ch.num}-B`,name:`${ch.name}：？？？（${ch.branch.enemyName}）`,recLevel:levelAt(ch,.58),branch:true,requires:`${ch.num}-5`,waves:[{type:fast,count:2,interval:.8},{type:`${ch.id}_branchboss`,count:1,interval:0}],rewards:scaleReward({gold:210,exp:180},mult),firstClear:{itemId:`${ch.id}_branch`},dropTable:[],secretHint:true});
  return{id:ch.id,num:ch.num,name:`第${ch.num}章 ${ch.name}`,lore:ch.lore,expanded:true,climateId:ch.climateId,stages};
}

export const CHAPTERS=[CHAPTER_1,...CHAPTER_SPECS.map(buildChapter),...CHAPTER_EXPANSION_16_20.map(buildExpandedChapter),...CHAPTER_EXPANSION_21_25.map(buildExpandedChapter),...CHAPTER_EXPANSION_26_29.map(buildExpandedChapter),...CHAPTER_EXPANSION_30.map(buildExpandedChapter),...CHAPTER_EXPANSION_31.map(buildExpandedChapter),...CHAPTER_EXPANSION_32.map(buildExpandedChapter),...CHAPTER_EXPANSION_33.map(buildExpandedChapter),...CHAPTER_EXPANSION_34.map(buildExpandedChapter),...CHAPTER_EXPANSION_35.map(buildExpandedChapter),...CHAPTER_EXPANSION_36.map(buildExpandedChapter),...CHAPTER_EXPANSION_37_39.map(buildExpandedChapter),...CHAPTER_EXPANSION_40_41.map(buildExpandedChapter),...CHAPTER_EXPANSION_42_45.map(buildExpandedChapter),...CHAPTER_EXPANSION_46_48.map(buildExpandedChapter),BEAST_TRAIL_CHAPTER,TIDEPATH_CHAPTER,ASHFIELD_CHAPTER,...SIDE_LOCATION_CHAPTERS,...SIDE_LOCATION_CHAPTERS_2,...SESSION8_LOCATION_CHAPTERS];
const ALL_REGION_TAGS={...CHAPTER_REGION_TAGS,...CHAPTER_EXPANSION_REGION_TAGS,...CHAPTER_EXPANSION_REGION_TAGS_21_25,...CHAPTER_EXPANSION_REGION_TAGS_26_29,...CHAPTER_EXPANSION_REGION_TAGS_30,...CHAPTER_EXPANSION_REGION_TAGS_31,...CHAPTER_EXPANSION_REGION_TAGS_32,...CHAPTER_EXPANSION_REGION_TAGS_33,...CHAPTER_EXPANSION_REGION_TAGS_34,...CHAPTER_EXPANSION_REGION_TAGS_35,...CHAPTER_EXPANSION_REGION_TAGS_36,...CHAPTER_EXPANSION_REGION_TAGS_37_39,...CHAPTER_EXPANSION_REGION_TAGS_40_41,...CHAPTER_EXPANSION_REGION_TAGS_42_45,...CHAPTER_EXPANSION_REGION_TAGS_46_48};
for(const ch of CHAPTERS){
  const tags=ALL_REGION_TAGS[ch.id]||[],profile=regionProfileForChapter(ch.id);
  ch.regionProfile=profile;
  for(const st of ch.stages){if(!st.dropRegionTags?.length)st.dropRegionTags=tags;if(profile){st.regionId=profile.id;st.regionTheme=profile.theme;st.fieldRule=profile.fieldRule;st.explorationEvents=profile.events;}}
}
export function finalStageOf(chapter){return chapter.stages.find(s=>s.boss)||chapter.stages[chapter.stages.length-1];}
export function findStage(stageId,riftKeys=[]){
 if(stageId.startsWith('regional-challenge-')){
  const def=regionalChallengeDef(stageId),chapter=def&&CHAPTERS.find(c=>c.id==='ch'+def.chapter);
  const stage=buildRegionalChallengeStage(def,chapter);return stage?{chapter,stage}:null;
 }
 if(stageId.startsWith('rift-')){const key=riftKeys.find(key=>key?.id===stageId.slice(5)),stage=buildRiftStage(key);return stage?{chapter:null,stage}:null;}
 if(stageId.startsWith('abyss-')){
  const raw=stageId.slice('abyss-'.length),[depthText,routeId]=raw.split('~');
  const depth=parseInt(depthText,10);
  if(Number.isFinite(depth)&&depth>=1)return{chapter:null,stage:buildAbyssStage(depth,[],routeId?{routeId}: {})};
  return null;
 }
 if(stageId.startsWith('secret-')){const stage=buildSecretRealmStage(stageId);return stage?{chapter:null,stage}:null;}
 if(stageId.startsWith('raid-')){const stage=buildRaidStage(stageId);return stage?{chapter:null,stage}:null;}
 if(stageId.startsWith('observedbranch-')){const stage=buildObservedBranchStage(stageId);return stage?{chapter:null,stage}:null;}
 for(const ch of CHAPTERS){const st=ch.stages.find(s=>s.id===stageId);if(st)return{chapter:ch,stage:st};}
 return null;
}
export function isChapterUnlocked(chapterIndex,isStageCleared){if(chapterIndex===0)return true;const ch=CHAPTERS[chapterIndex];if(ch?.unlocksAfter)return isStageCleared(ch.unlocksAfter);const prevChapter=CHAPTERS[chapterIndex-1];return isStageCleared(finalStageOf(prevChapter).id);} 
// Story Expansion must not silently move the already-live Abyss gate when new story chapters are appended.
// 外伝(gaiden)は本編の踏破条件にも含めない — 任意の寄り道なので。
export function isAbyssUnlocked(isStageCleared){return CHAPTERS.filter(ch=>ch.num<=25&&!ch.gaiden).every(ch=>isStageCleared(finalStageOf(ch).id));}

// Each chapter has its own trail journal. Existing clears count towards discovery.
const SIGNS = [
  ['逆さの道標','裏に刻まれた矢印を写した。',1],
  ['渡し守の忘れ物','古い櫂の柄に、渡し場の地図が残っていた。',1],
  ['蛍の行列','群れの先頭が二つの道を照らした。',2],
  ['行商人の野営跡','焚き火の灰から小銭を拾った。',1,0.12],
  ['旅人の石積み','石の隙間から古い銀貨が転がり落ちた。',1,0.18],
  ['双子の流星','二本の光が同じ尾根の向こうに沈んだ。',2],
];

export function trailView(chapter, stage, data) {
  if (!/^ch\d+$/.test(chapter?.id) || stage?.branch || stage?.bounty ||
      !/^\d+-\d+$/.test(stage?.id) || !chapter.stages.some(s => s.id === stage.id)) return null;
  const saved = data.trailJournal?.[chapter.id] || {};
  const known = chapter.stages.filter(s => /^\d+-\d+$/.test(s.id) && data.stageProgress?.[s.id]?.cleared).length;
  const clues = Math.min(3, Math.max(known, Number(saved.clues) || 0));
  const [name, lore, scout, keeper] = TRAIL_IDENTITIES[(chapter.num - 1) % TRAIL_IDENTITIES.length];
  const marks = (saved.marks | 0) & 7;
  const finalStage = finalStageOf(chapter);
  const sanctum = trailSanctum(chapter.num);
  const bossCleared = !!data.stageProgress?.[finalStage?.id]?.cleared;
  const sanctumUnlocked = (marks & 3) === 3 && bossCleared && !!sanctum;
  const paths = [
    { id:'brook', label:'浅瀬', foe:scout, hp:1.5, atk:1, stones:1, bit:1 },
    { id:'ridge', label:'険路', foe:keeper, hp:2, atk:1.2, stones:2, bit:2 },
  ];
  if (sanctumUnlocked && stage.id === finalStage.id) paths.push(sanctum);
  const seen = (saved.seen | 0) & 63;
  const lootMask = (saved.lootMask | 0) & 63;
  const forgeMask = (saved.forgeMask | 0) & 7;
  const rewardMask = (saved.rewardMask | 0) & 15;
  const entries = SIGNS.map(([title, text], i) => seen & (1 << i) ? title + '　' + text : null);
  return { name, lore, clues, marks, paths, last:saved.last, seen, entries, lootMask, forgeMask, rewardMask,
    sanctum, sanctumUnlocked, bossCleared, finalStageId:finalStage.id,
    open:clues === 3 && !!data.stageProgress?.[stage.id]?.cleared };
}

export function trailOutcome(view, path, rng = Math.random) {
  // A deliberate detour discovers a missing observation first. Ordinary runs
  // still draw randomly, excluding the previous event as in v6.1.
  const missing = SIGNS.map((_, i) => i).filter(i => !(view.seen & (1 << i)));
  const candidates = path && missing.length ? missing : SIGNS.map((_, i) => i).filter(i => i !== view.last);
  const last = candidates[Math.min(candidates.length - 1, Math.max(0, Math.floor(rng() * candidates.length)))];
  const [title, text, progress, goldRate = 0] = SIGNS[last];
  const clues = Math.min(3, view.clues + progress);
  const marks = view.marks | (path?.bit || 0);
  const completed = (marks & 3) === 3 && (view.marks & 3) !== 3;
  const firstSanctum = path?.id === 'sanctum' && !(view.marks & 4);
  const pathStones = (path?.stones || 0) + (completed ? 3 : 0) + (firstSanctum ? path.firstBonus : 0);
  const seen = view.seen | (1 << last);
  const journalBonus = seen === 63 && view.seen !== 63 ? 3 : 0;
  const discovery = view.clues < 3 && clues === 3 ? '　隠し道を発見！ 再戦で探索可能' : '';
  const hunt = path ? '　' + path.foe + '討伐・魔石 +' + pathStones +
    (completed ? '（両道制覇 +3込み）' : '') + (firstSanctum ? '（秘境初制覇 +6込み）' : '') : '';
  const journal = journalBonus ? '　探索記録完成・魔石 +' + journalBonus : '';
  return { record:{ clues, marks, last, seen, lootMask:(view.lootMask | 0) & 63, forgeMask:(view.forgeMask | 0) & 7, rewardMask:(view.rewardMask | 0) & 15 }, stones:pathStones + journalBonus, goldRate,
    materials:firstSanctum ? { [path.material]:path.materialCount } : null,
    message:title + '　' + text + '　' + view.name + ' ' + clues + '/3' + discovery + hunt + journal };
}
