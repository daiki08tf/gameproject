import { renderGearReview } from './equipment.js';
import { SETTLEMENT_MATERIALS } from '../data/settlement.js';
import { state } from '../state.js';
import { getItem, RARITY, rarityIndex } from '../data/equipment.js';
import { describeAffix } from '../data/affixes.js';
import { getRune } from '../data/runes.js';
import { getRune2 } from '../data/runes2.js';
import { equipment3Presentation, equipment3MetaText, equipment3SpecialLines, equipment3DropHeadline } from '../data/equipment3Presentation.js';
import { getConsumable } from '../data/consumables.js';

function resolveDrop(itemId) {
  const item = getItem(itemId);
  if (item) {
    const isWeaponInstance = state.isWeaponInstance(itemId);
    const isGearInstance = state.isGearInstance?.(itemId) || false;
    const isInstance = isWeaponInstance || isGearInstance;
    const legacyAffixes = isWeaponInstance ? state.weaponInstanceAffixes(itemId) : [];
    const inst = isInstance
      ? (state.equipmentInstance?.(itemId) || state.data.weaponInstances?.[itemId] || state.data.gearInstances?.[itemId] || null)
      : null;
    const p = equipment3Presentation(item, inst);
    if (p && isWeaponInstance && inst && p.affixes.length === 0 && legacyAffixes.length > 0) {
      p.affixes = legacyAffixes.map((a) => {const d = describeAffix(a);return {id:a.id,name:d.name,desc:d.desc,rarity:a.rarity,rarityLabel:a.rarity,greater:!!a.greater,roll:a.roll};});
    }
    // Session 7 — 位階昇格した個体は位階側の色・星数・肩書きで告知する。
    const instRank = isWeaponInstance ? state.weaponInstanceRank?.(itemId) : null;
    const rankUpgraded = instRank && instRank !== item.rarity;
    const stars = '★'.repeat(rarityIndex(rankUpgraded ? instRank : item.rarity));
    const rankTag = rankUpgraded ? `【${RARITY[instRank]?.label || instRank}級】 ` : '';
    let name = `${item.unique ? '◆ UNIQUE ' : ''}${rankTag}${stars ? stars + ' ' : ''}${p?.name || item.name}`;
    const lines = [];
    if (item.regionalLoot) lines.push('第' + item.regionalLoot.chapter + '章限定装備 — ' + item.regionalLoot.source + (['brook','ridge'].includes(item.regionalLoot.key) ? '／希少個体討伐' : ''));
    const meta = equipment3MetaText(p);
    if (meta) lines.push(meta);
    if (!item.unique && inst) {
      if (p.affixes.length) for (const a of p.affixes) lines.push(`${a.greater ? '★ ' : ''}[${a.rarityLabel}] ${a.name}: ${a.desc}`);
      else lines.push('オプションなし');
      lines.push(...equipment3SpecialLines(p));
    }
    if (item.unique && item.lore) lines.push(`「${item.lore}」`);
    if (lines.length) name += `\n${lines.join('\n')}`;
    return {name,color:RARITY[rankUpgraded ? instRank : item.rarity].color,equipment3:p,headline:equipment3DropHeadline(p)};
  }
  const rune = getRune(itemId);
  if (rune) return { name: rune.name, color: 'var(--accent)', equipment3: null, headline: null };
  const consumable = getConsumable(itemId);
  if (consumable) return { name: `${consumable.name}（どうぐ）`, color: 'var(--dc-ash-200, var(--accent))', equipment3: null, headline: null };
  return { name: itemId, color: '', equipment3: null, headline: null };
}

function appendDropChip(itemsEl, resolved) {
  const wrap = document.createElement('div');wrap.className = `result-drop-wrap${resolved.equipment3 ? ` eq3-${resolved.equipment3.quality}` : ''}`;
  if (resolved.headline) {const headline=document.createElement('div');headline.className='result-loot-headline';headline.textContent=resolved.headline;wrap.appendChild(headline);}
  const chip=document.createElement('div');chip.className='result-item-chip';chip.style.color=resolved.color;chip.style.whiteSpace='pre-line';chip.textContent=resolved.name;wrap.appendChild(chip);itemsEl.appendChild(wrap);
}

function renderLoot3Chase(result, itemsEl) {
  const chase=result?.loot3Chase;if(!chase)return;
  const wrap=document.createElement('div');wrap.className='result-drop-wrap eq3-special';
  const headline=document.createElement('div');headline.className='result-loot-headline';headline.textContent='――TARGET FARM BONUS――';wrap.appendChild(headline);
  const chip=document.createElement('div');chip.className='result-item-chip';chip.style.whiteSpace='pre-line';
  if(chase.type==='relicResonance') chip.textContent=`RELIC RESONANCE — ${chase.name}\n解放資源 +${chase.gold.toLocaleString()} Gold / +${chase.manastone} 魔石`;
  else if(chase.type==='uniqueEcho') chip.textContent=`UNIQUE ECHO — ${chase.name}\n試練残響 ${chase.echoes}/${chase.maxEchoes}（初期試練を最大25%補助）`;
  else chip.textContent='TARGET FARM BONUS';
  wrap.appendChild(chip);itemsEl.appendChild(wrap);
}

function renderVault(result,itemsEl){
  const vault=result?.world2?.vault;
  if(!vault||!vault.drops?.length)return;
  const wrap=document.createElement('div');wrap.className='rank-drop-banner';wrap.style.display='block';
  const head=document.createElement('div');head.className='rank-drop-name';head.textContent='TREASURE VAULT';wrap.appendChild(head);
  const sub=document.createElement('div');sub.className='rank-drop-sub';sub.textContent='深部に残されていた拾い物。'+(vault.weatherId?'気象の影響で位階が揺れている。':'');wrap.appendChild(sub);
  itemsEl.appendChild(wrap);
  for(const d of vault.drops){const isPrim=d.rank==='primordial',isRelic=d.rank==='relic';const banner=document.createElement('div');banner.className=`rank-drop-banner${isPrim?' primordial':''}`;
    banner.innerHTML=`<div class="rank-drop-name">${d.rankLabel?`【${d.rankLabel}】 `:''}${d.name}</div><div class="rank-drop-sub">${d.rankLabel?(isPrim?'原初の拾い物――同じ品は二度と拾えないかもしれない。':isRelic?'遺物級の拾い物。':'位階の高い拾い物。'):'拾い物。'}</div>`;
    itemsEl.appendChild(banner);}
}

function renderWorldEvent(result,itemsEl){
  const event=result?.world2?.event;
  if(!event)return;
  const card=document.createElement('div');card.className='stage-card branch';card.style.cssText='margin-top:12px;display:block';
  const head=document.createElement('div');head.innerHTML=`<div class="name">探索イベント — ${event.name}</div><div class="rec">${event.text||'旅の途中で何かを見つけた。'}</div>`;card.appendChild(head);
  const actions=document.createElement('div');actions.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin-top:8px';
  (event.choices||[]).forEach((label,index)=>{const btn=document.createElement('button');btn.className=index===0?'btn-main':'btn-sub';btn.textContent=label;btn.addEventListener('click',()=>{const resolved=state.world2ResolveEvent?.(event.id,index);actions.innerHTML='';const line=document.createElement('div');line.className='rec';if(resolved?.ok){const r=resolved.result||{};const gains=[r.gold?`Gold +${r.gold}`:'',r.keyFragments?`鍵片 +${r.keyFragments}`:''].filter(Boolean).join(' / ');line.textContent=`${r.hint||'選択した。'}${r.discovery?`　【発見：${r.discovery}】`:''}${gains?`　${gains}`:''}`;}else line.textContent='この出来事はすでに解決している。';card.appendChild(line);});actions.appendChild(btn);});
  card.appendChild(actions);itemsEl.appendChild(card);
}

function renderPhase13(result,itemsEl){
  const p=result?.phase13;if(!p)return;
  const card=document.createElement('div');card.className='stage-card branch';card.style.cssText='margin-top:12px;display:block';
  const rarity=p.rareHunt?`\nRARE HUNT: ${p.rareHunt.name}`:'';
  const unlocks=[...(p.newTitles||[]).map(x=>`称号「${x.name}」`),...(p.newFeats||[]).map(x=>`Build Feat: ${x}`)].join(' / ');
  card.innerHTML=`<div class="name">CHALLENGE RECORD — ${p.challenge?.name||'通常'}</div><div class="rec">${p.turns} turn / 最大 ${Number(p.maxDamage||0).toLocaleString()} dmg / 残HP ${Number(p.hpPct||0).toFixed(0)}%${rarity}${unlocks?`\nNEW: ${unlocks}`:''}</div>`;
  card.style.whiteSpace='pre-line';itemsEl.appendChild(card);
}

// 敗北ガイダンス（実機プレイテスト反映）：「GRINDしろ」と命令するのでは
// なく、現状に応じた「次の一手」の選択肢を最大3つ提示する。
// 提示は既知のUI導線（狩場周回・鍛冶屋・牧場・道具・戦術）だけに留める。
function defeatGuidance(result){
  const tips=[];
  const charLv=Number(state.characterLevel)||1,recLv=Number(result.recLevel)||0;
  if(recLv>charLv+2)tips.push(`前の狩場で鍛え直す（推奨Lv.${recLv}）`);
  const items=state.data.items||[];
  const heals=items.filter((id)=>{const c=getConsumable(id);return c&&(c.heal||c.healHp||c.hp||/herb|potion|heal/i.test(id));}).length;
  if(heals<2)tips.push('道具を備蓄する（鍛冶屋「道具」タブ）');
  tips.push('装備を見直す・鍛冶屋で強化する');
  if((state.data.companionParty||[]).some(Boolean))tips.push('仲間の育成・編成を見直す（牧場）');
  tips.push('敵の予兆を見て防御する・狙う敵を絞る');
  return tips.length?'\n次の一手：'+tips.slice(0,3).join(' ／ '):'';
}

export function renderResult(result) {
  const title=document.getElementById('resultTitle'),stats=document.getElementById('resultStats'),itemsEl=document.getElementById('resultItems');
  const panel=title.closest('.panel');
  if(result.retreated){title.textContent='RETREAT';title.style.color='var(--dc-ash-300)';if(panel)panel.dataset.tone='neutral';}else if(result.bountyUnique){title.textContent='BOUNTY CLEARED — UNIQUE FOUND';title.style.color='var(--dc-brass-300)';if(panel)panel.dataset.tone='success';}else if(result.bountyNemesis?.grew){title.textContent=`DEFEATED — ${result.bountyNemesis.title || 'NEMESIS'}`;title.style.color='var(--dc-danger-300)';if(panel)panel.dataset.tone='danger';}else if(result.cleared){title.textContent='STAGE CLEAR';title.style.color='';if(panel)panel.dataset.tone='success';}else{title.textContent='DEFEATED...';title.style.color='var(--dc-danger-300)';if(panel)panel.dataset.tone='danger';}
  stats.textContent=`獲得経験値: ${result.expGained} / 獲得ゴールド: ${result.goldGained}`+(result.world2?.fragment?` / 鍵片 +${result.world2.fragment}`:'')+(result.world2?.keyDungeon?` / 境界鍵路報酬 鍵片 +${result.world2.keyDungeon.keyFragments}`:'')+(result.bounty2?` / 賞金首の証 +${result.bounty2.marks}（所持 ${result.bounty2.totalMarks}）`:'')+(result.bounty2?.nemesisDefeated?' / 宿敵討伐ボーナス！':'')+(result.bountyNemesis?.grew?` / 宿敵Lv.${result.bountyNemesis.level}へ成長`:'')+(result.cleared?'':`（撃破分のみ・レベルや装備は失われません）${defeatGuidance(result)}`);
  if(result.trailMessage)stats.textContent+='\n探索　'+result.trailMessage;
  if(result.regionalChallengeResult){const r=result.regionalChallengeResult;stats.textContent+='\n地域挑戦 '+r.name+'　'+(r.first?'初制覇！':'制覇 '+r.clears+'回')+' ／ 魔石 +'+r.stones+' ／ 最短 '+r.bestRounds+'ラウンド'+(r.itemId?' ／ 専用装備獲得！':'');}
  if(result.regionalCommissionMessages?.length)stats.textContent+='\n'+result.regionalCommissionMessages.join('\n')+'\n章の地域依頼所で確認できます。';
  if(result.regionalRecruitAttempt){
    const attempt=result.regionalRecruitAttempt,r=result.regionalRecruitResult;
    stats.textContent+='\n地域勧誘　'+attempt.name+(attempt.regionalVariant?'・銀紋個体':'')+' '+Math.round(attempt.chance*100)+'%：'+
      (r?.accepted?'仲間になった！':r?.reason==='full'?'牧場が満員だった':r?'加入できませんでした':result.regionalRecruitCandidate?'加入候補':'今回は加入せず');
  }
  const project=state.pinnedConstruction?.();
  if(project?.next){
    const short=Object.entries(project.missing).filter(([,n])=>n>0)
      .map(([k,n])=>SETTLEMENT_MATERIALS[k].name+' '+n.toLocaleString()).join(' ／ ');
    stats.textContent+='\n建設目標　'+project.name+' Lv.'+project.target+
      (short?'　あと '+short:'　素材が揃いました');
    if(project.ready)stats.textContent+='\n建設可能　'+project.next.name+' Lv.'+project.next.level;
  }
  stats.style.whiteSpace = 'pre-line';
  itemsEl.innerHTML='';
  const normalItems=Array.isArray(result.items)?result.items:[],rune2Drops=Array.isArray(result.rune2Drops)?result.rune2Drops:[];
  if(normalItems.length===0&&rune2Drops.length===0&&!result.world2?.event&&!result.loot3Chase&&!result.phase13)itemsEl.innerHTML='<span class="hint" style="opacity:.6;font-size:12px;">ドロップなし</span>';
  else{
    renderGearReview(itemsEl,normalItems);
    for(const itemId of normalItems)appendDropChip(itemsEl,resolveDrop(itemId));
    for(const drop of rune2Drops){const rune=getRune2(drop.id);if(!rune)continue;const chip=document.createElement('div');chip.className='result-item-chip';chip.style.color='var(--accent)';chip.textContent=`RUNE ${rune.name} +${drop.amount}刻（${drop.owned}刻）`;itemsEl.appendChild(chip);}
  }
  renderLoot3Chase(result,itemsEl);
  renderVault(result,itemsEl);
  renderWorldEvent(result,itemsEl);
  renderPhase13(result,itemsEl);
  const equipBtn=document.getElementById('resultEquipBtn');equipBtn.classList.toggle('hidden',normalItems.length===0);
  attachScrollHint(stats);
}

function attachScrollHint(afterEl) {
  const panel=afterEl.closest('.panel');if(!panel)return;
  requestAnimationFrame(()=>{panel.querySelector('.scroll-hint')?.remove();if(panel.scrollHeight>panel.clientHeight+2){const hint=document.createElement('div');hint.className='scroll-hint';hint.textContent='▼ 下にスクロールできます';afterEl.after(hint);}});
}
