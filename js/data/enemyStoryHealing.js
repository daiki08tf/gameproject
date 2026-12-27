// All sources share one budget per live enemy. A new encounter gets new enemies.
export function storyHealing(engine, target, requested) {
  const s = engine.stage;
  if (!s || !/^ch\d+$/.test(engine.chapter?.id) || !/^\d+-\d+$/.test(s.id) ||
      s.branch || s.hunt || s.cursed || s.isRift || s.isAbyss || s.sideLocation ||
      s.bounty || s.arenaTraining || s.settlementDefenseIncidentId ||
      engine.worldTier?.rank > 0) return requested;
  if (!target || target.dead || !(requested > 0)) return 0;
  const used = target._storyHealing || 0;
  const remaining = Math.floor(target.maxHp * 0.75) - used;
  const actual = Math.max(0, Math.min(requested, target.maxHp - target.hp, remaining));
  target._storyHealing = used + actual;
  return actual;
}
