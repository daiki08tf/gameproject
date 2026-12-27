import { nextStageAfter } from '../data/resultNextStage.js';

// Retreat one extra stage at most. Re-clear the checkpoint before retrying the goal.
// Keep the retry budget in memory and discard it on manual intervention.
export function recoveryStep(previous, stage, chapter, result, rounds, cleared) {
  if (![1,3,5,10].includes(rounds) || !/^ch\d+$/.test(chapter?.id) ||
      result?.retreated || result?.world2?.event || typeof result?.cleared !== 'boolean' ||
      !stage || stage.hunt || stage.branch || stage.isRift || stage.isAbyss ||
      stage.secretRealm || stage.cursed || stage.arenaTraining || stage.settlementDefenseIncidentId) return null;
  const stages = chapter.stages.filter(s=>!s.branch);
  const i = stages.findIndex(s=>s.id===stage.id);
  if (i<0) return null;
  if (previous && previous.left>0) {
    const halt={halt:'育成を中断しました'};
    const next=nextStageAfter(stage);
    if (stage.id!==previous.farm.id || !cleared(stage.id) ||
        next?.id!==(previous.via?.id ?? previous.goal)) return halt;
    if (!result.cleared) {
      const safer=stages[i-1];
      if (previous.fallback || !stage.checkpoint || !safer || !cleared(safer.id) ||
          safer.boss || safer.midBoss || safer.checkpoint || safer.requiresField ||
          safer.climateGate || nextStageAfter(safer)?.id!==stage.id) return halt;
      return {...previous,via:previous.farm,farm:safer,fallback:true,left:rounds,action:'train'};
    }
    const left=previous.left-1;
    if (!left && previous.via) {
      return {...previous,farm:previous.via,via:null,left:1,action:'train'};
    }
    return {...previous,left,action:left?'repeat':'return'};
  }
  if (result.cleared) return null;
  const farm=stages[i-1];
  if (!farm || !cleared(farm.id) || nextStageAfter(farm)?.id!==stage.id)
    return {halt:'同じ章に育成用のクリア済み前ステージがありません'};
  const attempt=previous?.goal===stage.id ? previous.attempt+1 : 1;
  if (attempt>3) return {halt:'再挑戦3回で停止。装備や作戦を見直してください'};
  return {goal:stage.id,farm,attempt,left:rounds,action:'train'};
}
