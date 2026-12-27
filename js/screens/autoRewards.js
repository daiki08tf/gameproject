import { state } from '../state.js';
import { findStage } from '../data/stages.js';
import { getItem, baseItemId } from '../data/equipment.js';

export function session() {
  return { runs:0, wins:0, exp:0, gold:0, gear:0, sold:0, proceeds:0, changed:0, materials:{} };
}

export function addResult(total, result) {
  if(result.bossOrder)total.orders=(total.orders||0)+1;
  total.runs++;
  if (result.cleared) total.wins++;
  total.exp += result.expGained || 0;
  total.gold += result.goldGained || 0;
  total.gear += (result.items || []).filter(id => getItem(id)?.slot).length;
  for (const [key,n] of Object.entries(result.settlementMaterials || {}))
    total.materials[key] = (total.materials[key] || 0) + n;
}

export function summary(t) {
  const names = {wood:'古木',ore:'鉱石',hide:'魔獣皮',veilstone:'境界石'};
  const lines = [`${t.runs}戦 ${t.wins}勝  ·  EXP +${t.exp}  ·  ${t.gold} G  ·  装備 ${t.gear}点`];
  const mats = Object.entries(t.materials).map(([k,n])=>`${names[k] || k} +${n}`);
  if (mats.length) lines.push(mats.join('　'));
  if (t.orders) lines.push(`市場の復興依頼 +${t.orders}件`);
  if (t.changed) lines.push(`装備変更 ${t.changed}枠`);
  if (t.sold) lines.push(`売却 ${t.sold}点  +${t.proceeds} G`);
  return lines.join('\n');
}

// Only consider individually identified drops acquired since this battle started.
export function handleGear(t, result, startSeq, equip, sell, player=state) {
  if ((!equip && !sell) || !Number.isSafeInteger(startSeq) || !result.cleared) return;
  const data = player.data;
  const bases = new Set((result.items || []).map(baseItemId));
  const fresh = Object.keys(data.inventory).filter(id=>{
    const seq = Number(id.split('#')[1]);
    return bases.has(baseItemId(id)) && Number.isSafeInteger(seq) && seq>=startSeq &&
      seq<data.nextInstanceSeq && data.inventory[id]===1 && player.equipmentInstance?.(id);
  });
  if (!fresh.length) return;
  if (equip) {
    const old = {...data.equipped};
    player.autoEquipBest();
    t.changed += Object.keys(data.equipped).filter(slot=>old[slot]!==data.equipped[slot]).length;
  }
  if (!sell) return;
  const kept = new Map();
  function retain(id) {
    const base = baseItemId(id);
    const score = player.equipmentDecisionProfile?.(id)?.strategic;
    if (Number.isFinite(score)) kept.set(base,Math.max(kept.get(base) ?? -Infinity,score));
  }
  for (const id of Object.values(data.equipped)) if (id) retain(id);
  const candidates = new Set(fresh);
  for (const id of Object.keys(data.inventory)) {
    if (!candidates.has(id) && bases.has(baseItemId(id))) retain(id);
  }
  for (const id of fresh) {
    const base = baseItemId(id);
    const score = player.equipmentDecisionProfile?.(id)?.strategic;
    if (!Number.isFinite(score) || !kept.has(base) || score > kept.get(base)) {
      retain(id);
      continue;
    }
    const item = getItem(id), inst = player.equipmentInstance(id);
    const profile = player.equipmentDecisionProfile?.(id);
    if (!inst || !item || item.rarity!=='normal' || item.unique || item.setId || item.setName ||
        (inst.rank && inst.rank!=='normal') || inst.affixes?.length || inst.legendaryEffectId ||
        inst.curseId || inst.targetFarmHit || inst.greaterAffixCount ||
        (profile?.itemBonusPct ?? profile?.strategicPct) !== 0 ||
        player.isItemFavorite(id) || player.isItemLocked(id) || !player.canSellOrDismantle(id)) continue;
    const price = player.sellItem(id,1);
    if (price !== false) { t.sold++; t.proceeds+=price; }
  }
}

function campStage(id) {
  if (typeof id !== 'string' || !/^\d+-\d+$/.test(id)) return null;
  const found = findStage(id);
  if (!found || !/^ch\d+$/.test(found.chapter?.id) || found.stage.branch ||
      !state.isStageCleared(id)) return null;
  return found.stage;
}

// One minute grants 20% of the regular clear reward. Never simulate drops or story events.
export function beginCamp(id, now=Date.now()) {
  if (!campStage(id) || state.data.autoCamp) return false;
  state.data.autoCamp = {id, since:now};
  state.save();
  return true;
}

export function collectCamp(now=Date.now()) {
  const camp = state.data.autoCamp;
  if (!camp) return null;
  const stage = campStage(camp.id);
  delete state.data.autoCamp;
  state.save();
  if (!stage || !Number.isSafeInteger(camp.since)) return null;
  const minutes = Math.max(0,Math.min(480,Math.floor((now-camp.since)/60000)));
  if (!minutes) return '放置終了 ｜ 1分未満のため報酬なし';
  const xp = state.gainExp(Math.floor(stage.rewards.exp*minutes/5));
  const gold = state.gainGold(Math.floor(stage.rewards.gold*minutes/5));
  return `放置 ${minutes}分 ｜ EXP +${xp.characterGained ?? xp.gained} ・ ${gold} G`;
}
