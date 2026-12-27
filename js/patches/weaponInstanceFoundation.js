/* ============================================================
   Weapon instance foundation patch
   ------------------------------------------------------------
   PR#4 introduced per-drop weapon instance IDs (baseItemId#seq).
   This compatibility layer fixes legacy systems that still assumed
   same-name weapons shared one inventory key.

   Kept separate from state.js so the change is easy to review and
   remove once the same logic is folded into StateManager directly.
   ============================================================ */
import { state } from '../state.js';
import {
  getItem,
  baseItemId,
  powerScore,
  SLOTS,
  weaponAffinityBonus,
} from '../data/equipment.js';
import {
  EQUIPMENT_LAYER,
  WEAPON_CODEX_LAYER,
} from '../data/balance.js';
import { splitAffixesForApplication } from '../data/affixes.js';

function effectPowerScore(effects) {
  let score = 0;
  for (const e of effects || []) {
    const p = Math.abs(e.power || 0);
    const chance = e.chance == null ? 1 : Math.max(0, Math.min(1, e.chance));
    const triggerWeight = e.trigger === 'passive' ? 1 : chance;
    score += p * 220 * triggerWeight;
  }
  return score;
}

function statAffixScore(statBonus) {
  let score = 0;
  for (const [stat, value] of Object.entries(statBonus || {})) {
    const weight = (stat === 'critPct' || stat === 'armorPen' || stat === 'evasion') ? 260 : 180;
    score += Math.abs(value || 0) * weight;
  }
  return score;
}

state.weaponItemPower = function weaponItemPower(itemId) {
  const item = getItem(itemId);
  if (!item) return -Infinity;

  let score = powerScore(item);
  if (item.slot !== 'weapon') return score;

  // Session 7 — 位階昇格した個体は基礎スコア自体を引き上げる。
  score *= this.weaponInstanceRankStatMult(itemId);

  const enhanced = this.weaponEnhanceLevel(itemId);
  score *= 1 + enhanced * EQUIPMENT_LAYER.ENHANCE_BONUS_PER_LEVEL;

  const parts = splitAffixesForApplication(this.weaponInstanceAffixes(itemId));
  score += statAffixScore(parts.statBonus);
  score += effectPowerScore(parts.effects);

  const affinity = weaponAffinityBonus(item, this.currentJob.weapon);
  if (affinity) score *= affinity.mult;

  return Math.round(score * 10) / 10;
};

state.enhanceMaterialCandidates = function enhanceMaterialCandidates(targetId) {
  const targetBase = baseItemId(targetId);
  const out = [];
  const targetEquipped = Object.values(this.data.equipped || {}).includes(targetId);

  for (const [id, qty] of Object.entries(this.data.inventory)) {
    if (qty <= 0) continue;
    if (baseItemId(id) !== targetBase) continue;
    if (this.isItemLocked(id) || this.isItemFavorite(id)) continue;

    // If the weapon being enhanced itself lives in the bag, keep one physical
    // copy as the target. The old compatibility code only reserved unique
    // instance ids, so a legacy stacked weapon could consume its final copy as
    // its own Lv0->1 material and leave behind enhancement data for no weapon.
    const reserve = id === targetId && !targetEquipped ? 1 : 0;
    for (let i = reserve; i < qty; i++) out.push(id);
  }

  out.sort((a, b) => this.weaponItemPower(a) - this.weaponItemPower(b));
  return out;
};

// Quote one or more consecutive levels. No resource or inventory mutation here.
state.enhanceQuote = function(id, steps=1) {
  const level=this.weaponEnhanceLevel(id);
  if (getItem(id)?.slot!=='weapon' ||
      !(this.data.equipped.weapon===id || this.data.inventory[id]>0) ||
      !Number.isInteger(steps) || steps<1 || level+steps>EQUIPMENT_LAYER.ENHANCE_MAX_LEVEL) return null;
  let gold=0, essence=0, copies=0;
  for(let i=level;i<level+steps;i++){
    gold+=this.enhanceCost(i);
    essence+=this.essenceCostForEnhance(i);
    copies+=this.enhanceMaterialCount(i);
  }
  const affordable=this.data.gold>=gold;
  return {level,steps,gold,essence,copies,affordable,
    canPayEssence:affordable && this.data.weaponEssence>=essence};
};

state.canEnhanceWeapon = function canEnhanceWeapon(itemId, useEssence = false) {
  const q=this.enhanceQuote(itemId);
  return !!q && (useEssence ? q.canPayEssence :
    q.affordable && this.enhanceMaterialCandidates(itemId).length>=q.copies);
};

function clearInstanceData(id) {
  if (!state.isWeaponInstance(id)) return;
  delete state.data.weaponInstances[id];
  delete state.data.weaponEnhance[id];
  delete state.data.runeSockets[id];
  delete state.data.awakenedWeapons[id];
  delete state.data.weaponAffix[id];
  delete state.data.weaponAffix2[id];
  delete state.data.itemAwakenKills[id];
  delete state.data.itemLocked[id];
  delete state.data.itemFavorite[id];
}

function consumeInventoryUnit(id) {
  if ((state.data.inventory[id] || 0) <= 0) return false;
  state.data.inventory[id] -= 1;
  if (state.data.inventory[id] <= 0) {
    delete state.data.inventory[id];
    clearInstanceData(id);
  }
  return true;
}

// Revalidate the exact preview, including repeated IDs of legacy stacked weapons.
state.applyEnhancement = function(id, expectedLevel, steps, materials=null) {
  const q=this.enhanceQuote(id,steps);
  if(!q?.affordable || q.level!==expectedLevel) return false;
  if(materials===null){
    if(!q.canPayEssence) return false;
    this.data.weaponEssence-=q.essence;
  } else {
    if(!Array.isArray(materials) || materials.length!==q.copies) return false;
    const available=new Map();
    for(const key of this.enhanceMaterialCandidates(id)) available.set(key,(available.get(key)||0)+1);
    for(const key of materials){
      if(!available.get(key)) return false;
      available.set(key,available.get(key)-1);
    }
    for(const key of materials) consumeInventoryUnit(key);
  }
  this.data.gold-=q.gold;
  this.data.weaponEnhance[id]=q.level+steps;
  this.save();
  return true;
};

state.enhanceWeapon = function enhanceWeapon(itemId, useEssence = false) {
  const q=this.enhanceQuote(itemId);
  if(!q) return false;
  const materials=useEssence ? null : this.enhanceMaterialCandidates(itemId).slice(0,q.copies);
  return this.applyEnhancement(itemId,q.level,1,materials);
};

const originalSellItem = state.sellItem.bind(state);
state.sellItem = function sellItem(itemId, qty = 1) {
  const result = originalSellItem(itemId, qty);
  if (result !== false && (this.data.inventory[itemId] || 0) <= 0) clearInstanceData(itemId);
  if (result !== false) this.save();
  return result;
};

const originalDismantleItem = state.dismantleItem.bind(state);
state.dismantleItem = function dismantleItem(itemId, qty = 1) {
  const result = originalDismantleItem(itemId, qty);
  if (result !== false && (this.data.inventory[itemId] || 0) <= 0) clearInstanceData(itemId);
  if (result !== false) this.save();
  return result;
};

state.autoEquipBest = function autoEquipBest() {
  const pool = { ...this.data.inventory };
  for (const slot of SLOTS) {
    const id = this.data.equipped[slot];
    if (id) pool[id] = (pool[id] || 0) + 1;
  }

  const used = {};
  const newEquipped = {};

  const takeBest = (slotType) => {
    let best = null;
    let bestScore = -Infinity;
    for (const id in pool) {
      const remaining = pool[id] - (used[id] || 0);
      if (remaining <= 0) continue;
      const item = getItem(id);
      if (!item || item.slot !== slotType) continue;
      // Keep auto-equip subject to exactly the same level/weapon restrictions as
      // manual equip. The old accessory-specific path skipped this guard.
      if (!this.canEquipItem(item)) continue;
      const score = slotType === 'weapon' ? this.weaponItemPower(id) : powerScore(item);
      if (score > bestScore) {
        bestScore = score;
        best = id;
      }
    }
    return best;
  };

  for (const slot of ['weapon', 'shield', 'head', 'body']) {
    const chosen = takeBest(slot);
    newEquipped[slot] = chosen;
    if (chosen) used[chosen] = (used[chosen] || 0) + 1;
  }

  // Reuse the same guarded picker for accessories instead of maintaining a
  // second ranking path that can drift from canEquipItem(). Calling it twice is
  // quantity-safe because `used` is updated between picks.
  const accessory1 = takeBest('accessory');
  newEquipped.accessory1 = accessory1;
  if (accessory1) used[accessory1] = (used[accessory1] || 0) + 1;
  const accessory2 = takeBest('accessory');
  newEquipped.accessory2 = accessory2;
  if (accessory2) used[accessory2] = (used[accessory2] || 0) + 1;

  const newBag = {};
  for (const id in pool) {
    const left = pool[id] - (used[id] || 0);
    if (left > 0) newBag[id] = left;
  }

  this.data.inventory = newBag;
  this.data.equipped = newEquipped;
  this.save();
};

export { clearInstanceData };
