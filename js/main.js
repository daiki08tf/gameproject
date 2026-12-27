import { state } from './state.js';
import './patches/progressionCore.js';
import './patches/statusCalculationCore.js';
import './patches/progression3Core.js';
import './patches/progression3Combat.js';
import './patches/progression3Ui.js';
import './patches/levelRoadmap99999.js';
import './patches/progression3StoryExpansion.js';
import './patches/worldTierRuntime.js';
import './patches/battleRewardAccountingFix.js';
import './patches/jobCodexUi.js';
import './patches/inheritanceCore.js';
import './patches/inheritanceBalanceUi.js';
import './patches/rune2Core.js';
import './patches/rune2Special.js';
import './patches/equipment3Archetypes.js';
import './patches/weaponInstanceFoundation.js';
import './patches/equipment3Foundation.js';
import './patches/equipment3Greater.js';
import './patches/equipment3Legendary.js';
import './patches/equipment3Blacksmith.js';
import './patches/equipment3GearFoundation.js';
import './patches/options4Fusion.js';
import './patches/equipment3UniqueGearSafety.js';
import './patches/equipment3SetBonuses.js';
import './patches/regionalForgeRuntime.js';
import './patches/regionalCommissionRuntime.js';
import './patches/equipment3SmartLoot.js';
import './patches/loot3InventoryDecisions.js';
import './patches/equipment3AbyssEndgame.js';
import './patches/equipment3DebugSafety.js';
import './patches/weaponAffixResultVisibility.js';
import './patches/equipment3GearResultVisibility.js';
import './patches/combat2ElementAffixes.js';
import './patches/combat2ElementCore.js';
import './patches/combat2ElementBuilds.js';
import './patches/combat2WeaponTechniques.js';
import './patches/combat2SkillModifiers.js';
import './patches/combat2SkillModifierUi.js';
import './patches/combat2DebugSafety.js';
import './patches/combat3BattleGroups.js';
import './patches/combat3EnemyAI.js';
import './patches/combat3Formation.js';
import './patches/job3SpecializationCore.js';
import './patches/job3LegacyPassives.js';
import './patches/jobConstellationRuntime.js';
import './patches/companionFoundation.js';
import './patches/companionLevelCap.js';
import './patches/companionResetSafety.js';
import './patches/companionEvolution.js';
import './patches/companionSynergy.js';
import './patches/companion3Breeding.js';
import './patches/companionBattle.js';
import './patches/playerSkillTree.js';
import './patches/battle2RoadmapComplete.js';
import './patches/companionRecruitment.js';
import './patches/denlordLords.js';
import './patches/codexFoundation.js';
import './patches/companionBond.js';
import './patches/speciesMastery.js';
import './patches/worldClimate.js';
import './patches/mutationRuntime.js';
import './patches/rumorNetwork.js';
import './patches/session8World.js';
import './patches/session8GrowthCurve.js';
import './patches/battleIntegration3.js';
import './patches/battleIntegration3Final.js';
import './patches/codexUi.js';
import './patches/homeNavigation.js';
import './patches/worldMapUi.js';
import './patches/rune2Ui.js';
import './patches/rune2ObserveUi.js';
import './patches/systemCleanupAwakeningV2.js';
import './patches/awakening3Imprints.js';
import './patches/abyss2Pacts.js';
import './patches/abyss3Challenges.js';
import './patches/abyssRunBuild.js';
import './patches/exploration1Core.js';
import './patches/phase12FinaleRuntime.js';
import './patches/riftKeyCore.js';
import './patches/endgameDropContextFix.js';
import './patches/loot3RealmTargetFarm.js';
import './patches/legacyRuneRetirement.js';
import './patches/bountyFoundation.js';
import './patches/bountyUniqueFoundation.js';
import './patches/bountyUniqueCombat.js';
import './patches/uniqueTrialFoundation.js';
import './patches/loot3RealmChaseRewards.js';
import './patches/uniqueTrialCombat.js';
import './patches/uniqueTrialUi.js';
import './patches/uniqueBranchEffects.js';
import './patches/secretJobsPhase1.js';
import './patches/secretJobCodexBridge.js';
import './patches/secretJobsPhase2.js';
import './patches/pacingWalls.js';
import './patches/pacingMaterials.js';
import { showAbyssRunChoice } from './patches/abyssRunUi.js';
import { collectCamp } from './screens/autoRewards.js';
import { showToast } from './patches/toastFeedback.js';
import { TextBattleScreen } from './screens/textBattle.js';
import { renderHome } from './screens/home.js';
import { renderChapterSelect } from './screens/chapterSelect.js';
import { renderStageSelect, renderStageConfirm, getSelectedBlessingId } from './screens/stageSelect.js';
import { renderAbyssList, initAbyssTabs } from './screens/abyss.js';
import { renderEquipment, autoEquipBest } from './screens/equipmentFusion.js';
import { renderWeaponCodex, initWeaponCodexTabs } from './screens/weaponCodex.js';
import { renderJobs } from './screens/jobs.js';
import { renderBlacksmith, initBlacksmithTabs, focusEnhancement } from './screens/blacksmith.js';
import { renderRebirth, initRebirthTabs } from './screens/rebirthModern.js';
import { renderSpellScreen, initSpellScreen } from './screens/spellScreen.js';
import { renderResult } from './screens/result.js';
import { renderStatus } from './screens/status.js';
import { nextStageAfter } from './data/resultNextStage.js';
import { Audio_ } from './audio.js';
import { refreshRegionalChallengeEnemies } from './data/enemies.js';

// Derive optional bosses from the final calibrated story templates.
refreshRegionalChallengeEnemies();

const battle=new TextBattleScreen();let pendingStage=null,lastStageId=null,currentChapterIndex=0,cameFromAbyss=false,nextResultStage=null,nextResultRouteChoice=false,arenaGoldSnapshot=null;
battle.startTraining = stage => {
  if (!state.isStageCleared(stage.id) || stage.branch || stage.isAbyss || stage.isRift) return;
  pendingStage=stage;
  cameFromAbyss=false;
  startBattle(stage,getSelectedBlessingId());
};
function showScreen(id){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));document.getElementById(id).classList.add('active');}
function goHome(){if(state.abyssRun?.().active)state.abyssRunEnd();renderHome();showScreen('homeScreen');}
function goChapterSelect(){renderChapterSelect(chapterIndex=>goStageSelect(chapterIndex));showScreen('chapterSelectScreen');}
function goStageSelect(chapterIndex){currentChapterIndex=chapterIndex;renderStageSelect(chapterIndex,stage=>{cameFromAbyss=false;pendingStage=stage;renderStageConfirm(stage);showScreen('stageConfirmScreen');});showScreen('stageSelectScreen');}
function goAbyssList(){renderAbyssList(stage=>{cameFromAbyss=true;pendingStage=stage;renderStageConfirm(stage);showScreen('stageConfirmScreen');});showScreen('abyssScreen');}
function ensureNextStageButton(){let btn=document.getElementById('resultNextBtn');if(btn)return btn;const actions=document.querySelector('#resultScreen .confirm-actions');if(!actions)return null;btn=document.createElement('button');btn.id='resultNextBtn';btn.className='btn-main hidden';btn.textContent='次のステージへ';actions.appendChild(btn);btn.addEventListener('click',()=>{Audio_.tap();if(nextResultRouteChoice){goAbyssList();return;}if(!nextResultStage)return;pendingStage=nextResultStage;cameFromAbyss=!!nextResultStage.isAbyss;startBattle(nextResultStage,getSelectedBlessingId());});return btn;}
function updateNextStageButton(result,stage){document.getElementById('resultRetryBtn').textContent=stage?.isRift?'裂界鍵を選ぶ':'もう一度';if(stage?.arenaTraining){nextResultRouteChoice=false;nextResultStage=null;const btn=ensureNextStageButton();if(btn)btn.classList.add('hidden');return;}nextResultRouteChoice=!!(result?.cleared&&stage?.isAbyss);if(nextResultRouteChoice)nextResultStage=null;else{const pacts=stage?.isAbyss&&state.activeAbyssPacts?state.activeAbyssPacts((stage.abyssDepth||0)+1):[];nextResultStage=result?.cleared?nextStageAfter(stage,pacts):null;}const btn=ensureNextStageButton();if(!btn)return;const visible=nextResultRouteChoice||!!nextResultStage;btn.classList.toggle('hidden',!visible);if(nextResultRouteChoice)btn.textContent='次の道を選ぶ';else if(nextResultStage)btn.textContent=nextResultStage.isAbyss?`次の階へ (${nextResultStage.abyssDepth}F)`:'次のステージへ';}
function startBattle(stage,blessingId){lastStageId=stage.id;if(stage.isAbyss)state.abyssRunStart(stage.abyssDepth||1);showScreen('textBattleScreen');battle.start(stage.id,result=>{if(result.regionalChallengeLocked){goStageSelect(currentChapterIndex);showToast('地域挑戦はまだ開放されていません。');return;}if(stage.isRift&&result.keyMissing){goStageSelect('world3-branches');showToast('この裂界鍵は使用済みか、使用できません。別の鍵を選んでください。');return;}const arena=!!stage.arenaTraining;if(arena&&Number.isFinite(arenaGoldSnapshot)){state.data.gold=arenaGoldSnapshot;arenaGoldSnapshot=null;}result.rune2Drops=!arena&&result.cleared&&state.rollRune2DropForStage?state.rollRune2DropForStage(stage.id):[];if(arena)state.recordSettlementArenaResult?.(stage,result);if(stage.settlementDefenseIncidentId)state.resolveSettlementDefense?.(stage.settlementDefenseIncidentId,!!result.cleared);const newAbyssClear=!!(stage.isAbyss&&result.cleared&&state.abyssRunRecordClear(stage.abyssDepth||1));if(stage.isAbyss&&!result.cleared)state.abyssRunEnd();renderResult(result);updateNextStageButton(result,stage);showScreen('resultScreen');if(newAbyssClear){showAbyssRunChoice(stage.abyssDepth||1,choice=>{if(choice?.unlocked?.length){const names=choice.unlocked.map(s=>s.name).join(' / ');showToast(`SYNERGY UNLOCKED — ${names}`);}});}},blessingId,stage.hunt?{hunt:true,huntEliteChance:stage.huntEliteChance,dropMult:stage.dropMult,cursed:!!stage.cursed,trailChoice:stage.trailChoice}:null);}
window.addEventListener('settlement-arena-start',event=>{const detail=event.detail||{},stage=state.prepareSettlementArena?.(detail.modeId,detail.ruleId);if(!stage)return;Audio_.tap();pendingStage=stage;cameFromAbyss=false;arenaGoldSnapshot=state.data.gold;startBattle(stage,null);});
window.addEventListener('settlement-defense-start',event=>{const id=event.detail?.incidentId,stage=state.prepareSettlementDefenseBattle?.(id);if(!stage){showToast('この襲撃は今は挑めません。');return;}Audio_.tap();pendingStage=stage;cameFromAbyss=false;startBattle(stage,null);});
// タイトル→ホーム。インライン起動スクリプト（index.html）がモジュール評価中の
// タップを __bladeValeStartQueued に記録しているので、ここで回収する。
// 二重起動は dataset.starting のまま残るボタン状態と starting フラグで防ぐ。
let titleStarted=false;
function startFromTitle(){if(titleStarted)return;titleStarted=true;Audio_.tap();const campReport=collectCamp();goHome();if(campReport)showToast(campReport);}
document.getElementById('titleStartBtn').addEventListener('click',startFromTitle);
if(window.__bladeValeStartQueued)queueMicrotask(startFromTitle);
document.getElementById('goStageBtn').addEventListener('click',()=>{Audio_.tap();goChapterSelect();});document.getElementById('goEquipBtn').addEventListener('click',()=>{Audio_.tap();renderEquipment();showScreen('equipmentScreen');});document.getElementById('goStatusBtn').addEventListener('click',()=>{Audio_.tap();renderStatus();showScreen('statusScreen');});document.getElementById('statusBackBtn').addEventListener('click',()=>{Audio_.tap();goHome();});document.getElementById('goJobBtn').addEventListener('click',()=>{Audio_.tap();renderJobs();showScreen('jobsScreen');});document.getElementById('goBlacksmithBtn').addEventListener('click',()=>{Audio_.tap();renderBlacksmith();showScreen('blacksmithScreen');});document.getElementById('goRebirthBtn').addEventListener('click',()=>{Audio_.tap();renderRebirth();showScreen('rebirthScreen');});document.getElementById('goSpellBtn').addEventListener('click',()=>{Audio_.tap();renderSpellScreen();showScreen('spellScreen');});document.getElementById('goAbyssBtn').addEventListener('click',()=>{if(!state.isAbyssUnlocked())return;Audio_.tap();goAbyssList();});
document.getElementById('chapterBackBtn').addEventListener('click',()=>{Audio_.tap();goHome();});document.getElementById('stageBackBtn').addEventListener('click',()=>{Audio_.tap();goChapterSelect();});document.getElementById('confirmBackBtn').addEventListener('click',()=>{Audio_.tap();cameFromAbyss?goAbyssList():goStageSelect(currentChapterIndex);});document.getElementById('confirmStartBtn').addEventListener('click',()=>{Audio_.tap();startBattle(pendingStage,getSelectedBlessingId());});document.getElementById('abyssBackBtn').addEventListener('click',()=>{Audio_.tap();goHome();});initAbyssTabs();
document.addEventListener('bladevale:enhance',({detail:id})=>{
  if(!document.getElementById('equipmentScreen').classList.contains('active'))return;
  if(id!==state.data.equipped.weapon && !(state.data.inventory[id]>0))return;
  focusEnhancement(id);
  renderBlacksmith();
  showScreen('blacksmithScreen');
});
document.getElementById('equipBackBtn').addEventListener('click',()=>{Audio_.tap();goHome();});document.getElementById('autoEquipBtn').addEventListener('click',()=>autoEquipBest());document.getElementById('weaponCodexBtn').addEventListener('click',()=>{Audio_.tap();renderWeaponCodex();showScreen('weaponCodexScreen');});document.getElementById('weaponCodexBackBtn').addEventListener('click',()=>{Audio_.tap();renderEquipment();showScreen('equipmentScreen');});initWeaponCodexTabs();
document.getElementById('jobsBackBtn').addEventListener('click',()=>{Audio_.tap();goHome();});document.getElementById('blacksmithBackBtn').addEventListener('click',()=>{Audio_.tap();goHome();});initBlacksmithTabs();document.getElementById('rebirthBackBtn').addEventListener('click',()=>{Audio_.tap();goHome();});initRebirthTabs();document.getElementById('spellBackBtn').addEventListener('click',()=>{Audio_.tap();goHome();});initSpellScreen();
document.getElementById('resultHomeBtn').addEventListener('click',()=>{Audio_.tap();goHome();});document.getElementById('resultEquipBtn').addEventListener('click',()=>{Audio_.tap();if(state.abyssRun?.().active)state.abyssRunEnd();renderEquipment();showScreen('equipmentScreen');});document.getElementById('resultRetryBtn').addEventListener('click',()=>{Audio_.tap();if(pendingStage?.isRift){goStageSelect('world3-branches');return;}if(lastStageId){if(pendingStage?.arenaTraining)arenaGoldSnapshot=state.data.gold;startBattle(pendingStage,getSelectedBlessingId());}});ensureNextStageButton();showScreen('titleScreen');
