import { state } from '../state.js';
import { getItem, RARITY, WEAPON_TYPES, WEAPON_MASTERY_THRESHOLD } from '../data/equipment.js';
import { allJobs } from '../data/jobsPhase8.js';
import { Audio_ } from '../audio.js';
import { showToast } from '../patches/toastFeedback.js';
import { EQUIPMENT_LAYER, AWAKENED_EQUIP_LAYER, EXTREME_AFFIX_LAYER, AWAKENED_ITEM_LAYER, WEAPON_CODEX_LAYER } from '../data/balance.js';
import { renderRune2Dashboard } from '../patches/rune2Ui.js';
import { CONSUMABLE_SHOP, getConsumable } from '../data/consumables.js';
import { renderRegionalForgeTab } from './regionalForge.js';

const AFFIX_STAT_LABEL = { atk: 'ATK', def: 'DEF', hp: 'HP', mag: 'MAG', spd: 'SPD', crit: 'CRIT' };

let activeTab = 'enhance';

export function initBlacksmithTabs() {
  document.querySelectorAll('#blacksmithScreen .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio_.tap();
      activeTab = btn.dataset.tab;
      renderBlacksmith();
    });
  });
}

export function renderBlacksmith() {
  document.getElementById('manastoneText').textContent = `魔石 ${state.data.manastone}`;
  document.querySelectorAll('#blacksmithScreen .tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });
  const content = document.getElementById('blacksmithContent');
  content.innerHTML = '';
  // "rune" タブは旧武器ソケット式Runeを完全に廃止し、Rune 2.0ダッシュボードへ
  // 直接委譲する（以前はここでrenderRuneTab()が廃止済みソケットUI/craftRune()
  // を描画し、rune2Ui.jsのsetTimeout(...,0)が後追いで上書きする競合構造だった）。
  if (activeTab === 'enhance') renderEnhanceTab(content);
  else if (activeTab === 'regional') renderRegionalForgeTab(content, renderBlacksmith);
  else if (activeTab === 'rune') renderRune2Dashboard();
  else if (activeTab === 'awakenitem') renderAwakenedItemTab(content);
  else if (activeTab === 'tools') renderToolsTab(content);
  else if (activeTab === 'dispose') renderDisposeTab(content);
  else renderMasteryTab(content);
}

// ---------------------------------------------------------
// 強化タブ
// ---------------------------------------------------------
let focusWeapon=null;
export function focusEnhancement(id) {
  activeTab='enhance';
  focusWeapon=id;
}

function forgeButton(text, action) {
  const button=document.createElement('button');
  button.className='forge-card-btn';
  button.textContent=text;
  button.addEventListener('click',action);
  return button;
}

function weaponLabel(id) {
  const inst=state.data.weaponInstances?.[id];
  const serial=id.includes('#')?' #'+id.split('#')[1]:'';
  return (inst?.displayName||getItem(id).name)+serial+'　+'+state.weaponEnhanceLevel(id);
}

function renderEnhanceTab(content) {
  const equipped=state.data.equipped.weapon;
  const ids=[...new Set([equipped,...Object.keys(state.data.inventory)])]
    .filter(id=>id && (id===equipped || state.data.inventory[id]>0) && getItem(id)?.slot==='weapon');
  if (!ids.length) {
    content.textContent='武器を入手すると強化できるようになります';
    return;
  }
  const max=EQUIPMENT_LAYER.ENHANCE_MAX_LEVEL;
  const guide=document.createElement('div');
  guide.className='forge-card';
  const budget=document.createElement('strong');
  budget.textContent='Gold '+state.data.gold+'　武器の欠片 '+state.data.weaponEssence;
  const search=document.createElement('input');
  search.type='search';
  search.placeholder='武器名・個体番号で検索';
  search.setAttribute('aria-label',search.placeholder);
  const select=document.createElement('select');
  select.setAttribute('aria-label','強化する武器');
  for(const el of [search,select]){
    el.style.cssText='display:block;width:100%;box-sizing:border-box;margin-top:10px;padding:10px;border-radius:8px;font-size:16px;background:#19222d;color:#fff;border:1px solid #66717e';
  }
  guide.append(budget,search,select);
  const panel=document.createElement('div');
  content.append(guide,panel);
  const labels=ids.map(id=>({id,text:(id===equipped?'装備中　':'')+
    (state.isItemFavorite(id)?'お気に入り　':'')+weaponLabel(id)}));
  function list(preferred){
    select.replaceChildren();
    const term=search.value.trim().toLowerCase();
    for(const {id,text} of labels){
      if(!text.toLowerCase().includes(term))continue;
      const option=document.createElement('option');
      option.value=id;option.textContent=text;
      select.appendChild(option);
      if(id===preferred)option.selected=true;
    }
    select.disabled=!select.options.length;
    show(select.value);
  }
  function show(id){
    panel.replaceChildren();
    if(!id){panel.textContent='該当する武器がありません';return;}
    const item=getItem(id),level=state.weaponEnhanceLevel(id);
    const card=document.createElement('div');
    card.className='forge-card';
    panel.appendChild(card);
    function line(parent,text){
      const p=document.createElement('p');p.className='forge-card-sub';p.textContent=text;
      parent.appendChild(p);return p;
    }
    const title=document.createElement('strong');
    title.style.color=RARITY[item.rarity].color;title.textContent=weaponLabel(id);
    card.appendChild(title);
    const bonus=n=>Math.round(n*EQUIPMENT_LAYER.ENHANCE_BONUS_PER_LEVEL*100);
    if(level>=max){
      line(card,'強化上限　+'+bonus(level)+'%');
      panel.appendChild(renderAwakenWeaponCard(id,item));
      if(state.weaponAwakenedRank(id)>=EXTREME_AFFIX_LAYER.REQUIRE_AWAKENED_RANK)
        panel.appendChild(renderAffixCard(id,item));
      return;
    }
    const available=state.enhanceMaterialCandidates(id);
    const quote=state.enhanceQuote(id);
    const cost=quote.gold;
    line(card,`次の強化　+${bonus(level)}% → +${bonus(level+1)}%　Gold${cost}`);
    line(card,`合成に使える同名武器 ${available.length}本 ／ 必要 ${quote.copies}本　または欠片 ${quote.essence}個`);
    const steps=document.createElement('select');
    steps.style.cssText=select.style.cssText;
    steps.setAttribute('aria-label','強化後のレベル');
    for(let n=1;n<=max-level;n++){
      const option=document.createElement('option');
      option.value=String(n);option.textContent='+'+level+' → +'+(level+n)+'　強化後 +'+bonus(level+n)+'%';
      steps.appendChild(option);
    }
    const preview=document.createElement('div');
    card.append(steps,preview);
    function plan(){
      preview.replaceChildren();
      const n=Number(steps.value),q=state.enhanceQuote(id,n);
      if(!q || q.level!==level){renderBlacksmith();return;}
      const missing=(amount,stock)=>amount>stock?'（あと'+(amount-stock)+'）':'';
      line(preview,'合計 Gold '+q.gold+missing(q.gold,state.data.gold)+'　欠片 '+q.essence+missing(q.essence,state.data.weaponEssence));
      function apply(materials){
        if(state.applyEnhancement(id,level,n,materials)){
          Audio_.pickup();showToast(item.name+' を +'+(level+n)+' に強化しました');
        }else showToast('所持品が変わりました。もう一度確認してください');
        focusWeapon=id;renderBlacksmith();
      }
      const essence=forgeButton('欠片 '+q.essence+'個 ＋ Gold '+q.gold+' で強化',()=>apply(null));
      essence.disabled=!q.canPayEssence;
      preview.appendChild(essence);
      const details=document.createElement('details'),summary=document.createElement('summary');
      summary.style.cssText='padding:14px 0;cursor:pointer';
      summary.textContent='同名武器で合成　'+available.length+'本中 '+q.copies+'本を選択';
      details.appendChild(summary);preview.appendChild(details);
      line(details,'選んだ武器は消滅します。ロック・お気に入り・対象の1本は除外済みです。');
      const boxes=[];
      const commit=forgeButton('',()=>apply(boxes.filter(b=>b.checked).map(b=>b.value)));
      function count(){
        const total=boxes.filter(b=>b.checked).length;
        commit.textContent=total+'/'+q.copies+'本を消費 ＋ Gold '+q.gold+' で合成';
        commit.disabled=!q.affordable || total!==q.copies;
      }
      for(const key of available){
        const label=document.createElement('label'),box=document.createElement('input');
        box.type='checkbox';box.value=key;box.addEventListener('change',count);
        boxes.push(box);
        const inst=state.data.weaponInstances?.[key];
        const affixes=state.equipmentDecisionProfile?.(key)?.presentation?.affixes||[];
        const info=[weaponLabel(key),inst?.itemPower?'IP '+inst.itemPower:'',inst?.legendaryEffectId?'伝説効果':'',
          ...affixes.map(a=>(a.greater?'★':'')+a.name)].filter(Boolean).join(' ・ ');
        label.style.cssText='display:block;padding:10px 0;overflow-wrap:anywhere';
        label.append(box,document.createTextNode(' '+info));details.appendChild(label);
      }
      details.appendChild(commit);count();
    }
    steps.addEventListener('change',plan);plan();
  }
  search.addEventListener('input',()=>list(select.value));
  select.addEventListener('change',()=>show(select.value));
  list(focusWeapon||equipped);
  focusWeapon=null;
}

function renderAwakenWeaponCard(id, item) {
  const rank = state.weaponAwakenedRank(id);
  const maxed = rank >= AWAKENED_EQUIP_LAYER.MAX_RANK;
  const cost = state.awakenWeaponCost(rank);
  const canDo = state.canAwakenWeapon(id);
  const needAwakening = state.data.awakenings < AWAKENED_EQUIP_LAYER.REQUIRE_AWAKENINGS;

  const card = document.createElement('div');
  card.className = 'forge-card';
  card.innerHTML = `
    <div class="forge-card-top">
      <div class="forge-card-name">${item.name}（目覚め）</div>
      <div>Lv.${rank}/${AWAKENED_EQUIP_LAYER.MAX_RANK}</div>
    </div>
    <div class="forge-card-sub">目覚めボーナス +${Math.round(rank * AWAKENED_EQUIP_LAYER.BONUS_PER_RANK * 100)}%（強化ボーナスとは別枠で加算）
      ${needAwakening ? '<br>※覚醒の祭壇で1回以上「覚醒」すると目覚めさせられるようになります' : ''}</div>
    <button class="forge-card-btn" ${maxed || !canDo ? 'disabled' : ''}>
      ${maxed ? 'MAX' : `目覚めさせる（魔石${cost}）`}
    </button>
  `;
  card.querySelector('button').addEventListener('click', () => {
    if (state.awakenWeapon(id)) { Audio_.jobMastered(); showToast(`${item.name} が目覚めた！`); focusWeapon=id; renderBlacksmith(); }
  });
  return card;
}

// 強化＋目覚め両方MAXの武器だけが挑める最後の仕上げ：極Affix（Phase 5）
// ランダムに1ステータスへ追加%ボーナスを付与する。何度でも再抽選できる。
function renderAffixCard(id, item) {
  const affix = state.weaponAffix(id);
  const canDo = state.canRollAffix(id);
  const card = document.createElement('div');
  card.className = 'forge-card';
  card.innerHTML = `
    <div class="forge-card-top">
      <div class="forge-card-name">${item.name}（極Affix）</div>
    </div>
    <div class="forge-card-sub">${affix
      ? `現在の付与効果：${AFFIX_STAT_LABEL[affix.stat] || affix.stat}+${Math.round(affix.pct * 1000) / 10}%（再抽選すると上書きされます）`
      : 'まだ極Affixは付与されていません'}</div>
    <button class="forge-card-btn" ${canDo ? '' : 'disabled'}>
      ${affix ? '再抽選する' : '極める'}（Gold${EXTREME_AFFIX_LAYER.ROLL_COST_GOLD} + 魔石${EXTREME_AFFIX_LAYER.ROLL_COST_MANASTONE}）
    </button>
  `;
  card.querySelector('button').addEventListener('click', () => {
    if (state.rollAffix(id)) { Audio_.jobMastered(); showToast(`${item.name} に極Affixを付与した！`); focusWeapon=id; renderBlacksmith(); }
  });
  return card;
}

// ---------------------------------------------------------
// ルーンタブ（旧武器ソケット式Runeは廃止済み。Rune 2.0ダッシュボードは
// renderBlacksmith()からrenderRune2Dashboard()へ直接委譲する）
// ---------------------------------------------------------

// ---------------------------------------------------------
// 武器熟練タブ
// ---------------------------------------------------------
function renderMasteryTab(content) {
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = 'その武器種を装備して敵を倒すと熟練度が貯まる。マスターすると以後どの職業でも装備できるようになる。';
  content.appendChild(hint);

  const jobsByWeapon = {};
  for (const job of allJobs()) {
    for(const type of job.weapons||[job.weapon]) (jobsByWeapon[type] ||= []).push(job.name);
  }

  for (const typeId in WEAPON_TYPES) {
    const wt = WEAPON_TYPES[typeId];
    const kills = state.weaponKillCount(typeId);
    const mastered = state.isWeaponMastered(typeId);
    const pct = Math.min(100, (kills / WEAPON_MASTERY_THRESHOLD) * 100);
    const card = document.createElement('div');
    card.className = 'forge-card';
    card.innerHTML = `
      <div class="forge-card-top">
        <div class="forge-card-name">${wt.name}${mastered ? '<span class="mastered-badge">★マスター済み</span>' : ''}</div>
        <div>${Math.min(kills, WEAPON_MASTERY_THRESHOLD)}/${WEAPON_MASTERY_THRESHOLD}</div>
      </div>
      <div class="forge-card-sub">得意職業: ${(jobsByWeapon[typeId] || []).join('・') || '-'}</div>
      <div class="bar xp-bar small"><div class="fill" style="width:${pct}%"></div></div>
    `;
    content.appendChild(card);
  }
}

// ---------------------------------------------------------
// 覚醒装備タブ（本来仕様：固有効果を持つ特殊装備限定、キル数で成長）
// ---------------------------------------------------------
function renderAwakenedItemTab(content) {
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = `固有能力を持つ特殊な装備だけが対象。装備して敵を倒すと育つ（キル数 ${AWAKENED_ITEM_LAYER.KILLS_TIER1}で極Affix枠+1、${AWAKENED_ITEM_LAYER.KILLS_TIER2}で固有能力が強化される）。`;
  content.appendChild(hint);

  const candidates = new Set();
  for (const slot in state.data.equipped) {
    const id = state.data.equipped[slot];
    if (id && state.isAwakenedItemEligible(id)) candidates.add(id);
  }
  for (const id in state.data.inventory) {
    if (state.isAwakenedItemEligible(id)) candidates.add(id);
  }
  for (const id in state.data.itemAwakenKills) {
    if (state.isAwakenedItemEligible(id)) candidates.add(id);
  }

  if (candidates.size === 0) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '対象となる固有装備をまだ所持していません';
    content.appendChild(p);
    return;
  }

  for (const id of candidates) {
    content.appendChild(renderAwakenedItemCard(id));
  }
}

function renderAwakenedItemCard(id) {
  const item = getItem(id);
  const kills = state.itemAwakenKillCount(id);
  const tier = state.itemAwakenTier(id);
  const pct = Math.min(100, (kills / AWAKENED_ITEM_LAYER.KILLS_TIER2) * 100);
  const equipped = Object.values(state.data.equipped).includes(id);

  const card = document.createElement('div');
  card.className = 'forge-card';
  card.innerHTML = `
    <div class="forge-card-top">
      <div class="forge-card-name" style="color:${RARITY[item.rarity].color}">${item.name}${tier >= 2 ? '<span class="mastered-badge">★固有能力強化済み</span>' : ''}</div>
      <div>${kills}/${AWAKENED_ITEM_LAYER.KILLS_TIER2}</div>
    </div>
    <div class="forge-card-sub">
      ${(item.effects || []).map((e) => `◆${e.name}: ${e.desc}`).join('<br>')}
      ${!equipped ? '<br>※装備していないと覚醒キルは増えません' : ''}
    </div>
    <div class="bar xp-bar small"><div class="fill" style="width:${pct}%"></div></div>
  `;
  appendAffix2Section(card, id, tier);
  return card;
}

// 第2の極Affix枠（tier1到達で解放）の抽選UI
function appendAffix2Section(card, id, tier) {
  const wrap = document.createElement('div');
  wrap.style.marginTop = '8px';
  if (tier < 1) {
    wrap.innerHTML = `<div class="forge-card-sub">あと${Math.max(0, AWAKENED_ITEM_LAYER.KILLS_TIER1 - state.itemAwakenKillCount(id))}キルで第2の極Affix枠が解放されます</div>`;
    card.appendChild(wrap);
    return;
  }
  const affix2 = state.weaponAffix2(id);
  const canDo = state.canRollAffix2(id);
  wrap.innerHTML = `
    <div class="forge-card-sub">${affix2
      ? `第2Affix：${AFFIX_STAT_LABEL[affix2.stat] || affix2.stat}+${Math.round(affix2.pct * 1000) / 10}%（再抽選すると上書きされます）`
      : '第2の極Affix枠が解放されています（まだ付与されていません）'}</div>
    <button class="forge-card-btn" ${canDo ? '' : 'disabled'}>
      ${affix2 ? '再抽選する' : '極める'}（Gold${EXTREME_AFFIX_LAYER.ROLL_COST_GOLD} + 魔石${EXTREME_AFFIX_LAYER.ROLL_COST_MANASTONE}）
    </button>
  `;
  wrap.querySelector('button').addEventListener('click', () => {
    if (state.rollAffix2(id)) { Audio_.jobMastered(); showToast(`${getItem(id)?.name || ''} に第2の極Affixを付与した！`); renderBlacksmith(); }
  });
  card.appendChild(wrap);
}

// ---------------------------------------------------------
// 道具タブ（どうぐ屋）：戦闘で使う消耗品をGoldで購入する。
// ボス戦の壁に対して「レベル上げ以外の準備手段」を用意し、
// 序盤のGoldに明確な使い道（備蓄）を与える。
// ---------------------------------------------------------
function renderToolsTab(content) {
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = `戦闘中に「どうぐ」コマンドから使う消耗品。使うと1ターンを消費する。ボス戦前に備えておくと立ち回りの幅が広がる。（所持Gold: ${state.data.gold}）`;
  content.appendChild(hint);

  for (const id of CONSUMABLE_SHOP) {
    const itemDef = getConsumable(id);
    if (!itemDef) continue;
    const owned = state.consumableCount(id);
    const canBuy = state.canBuyConsumable(id);
    const card = document.createElement('div');
    card.className = 'forge-card';
    card.innerHTML = `
      <div class="forge-card-top">
        <div class="forge-card-name">${itemDef.name}<span class="forge-card-sub">　所持: ${owned}個</span></div>
        <div>Gold${itemDef.price}</div>
      </div>
      <div class="forge-card-sub">${itemDef.desc}</div>
      <button class="forge-card-btn" ${canBuy ? '' : 'disabled'}>買う（Gold${itemDef.price}）</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (state.buyConsumable(id)) { Audio_.pickup(); showToast(`${itemDef.name}を買った`); renderBlacksmith(); }
    });
    content.appendChild(card);
  }
}

// ---------------------------------------------------------
// 整理タブ（Blade Vale 2.1：大量に拾う武器の売却・分解、元指示26・27番）
// ロック中の装備は対象外（誤操作防止）。分解すると「武器の欠片」（強化タブ
// で同名武器の代わりに使える汎用素材）が手に入る。
// ---------------------------------------------------------
function renderDisposeTab(content) {
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = `売却でゴールド、分解で「武器の欠片」（強化タブで同じ武器の代わりに使える汎用素材、所持: ${state.data.weaponEssence}個）を得る。ロック中の装備は対象外。`;
  content.appendChild(hint);

  const ids = Object.keys(state.data.inventory).filter((id) => (state.data.inventory[id] || 0) > 0);
  if (ids.length === 0) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '所持品がありません';
    content.appendChild(p);
    return;
  }

  ids.sort((a, b) => (getItem(b) ? getItem(b).rarity : '').localeCompare(getItem(a) ? getItem(a).rarity : ''));
  for (const id of ids) {
    const item = getItem(id);
    if (!item) continue;
    const qty = state.data.inventory[id];
    const locked = state.isItemLocked(id);
    const sellGold = WEAPON_CODEX_LAYER.SELL_GOLD[item.rarity] || 0;
    const dismantleEssence = WEAPON_CODEX_LAYER.DISMANTLE_ESSENCE[item.rarity] || 0;
    const card = document.createElement('div');
    card.className = 'forge-card';
    card.innerHTML = `
      <div class="forge-card-top">
        <div class="forge-card-name" style="color:${RARITY[item.rarity].color}">${item.name} ×${qty}${state.isItemFavorite(id) ? ' ★' : ''}${locked ? ' [LOCK]' : ''}</div>
        <div>${RARITY[item.rarity].label}</div>
      </div>
      <div class="forge-card-sub">売却: Gold${sellGold}/個　／　分解: ${dismantleEssence}欠片/個${locked ? '<br>※ロック中は売却・分解できません' : ''}</div>
    `;
    const btnRow = document.createElement('div');
    btnRow.style.display = 'flex';
    btnRow.style.gap = '6px';
    btnRow.style.marginTop = '6px';
    const sellBtn = document.createElement('button');
    sellBtn.className = 'forge-card-btn';
    sellBtn.textContent = '売却(1個)';
    sellBtn.disabled = locked;
    sellBtn.addEventListener('click', () => { if (state.sellItem(id, 1)) { Audio_.pickup(); renderBlacksmith(); } });
    const dismantleBtn = document.createElement('button');
    dismantleBtn.className = 'forge-card-btn';
    dismantleBtn.textContent = '分解(1個)';
    dismantleBtn.disabled = locked;
    dismantleBtn.addEventListener('click', () => { if (state.dismantleItem(id, 1)) { Audio_.pickup(); renderBlacksmith(); } });
    const lockBtn = document.createElement('button');
    lockBtn.className = 'inline-btn';
    lockBtn.textContent = locked ? 'ロック解除' : 'ロックする';
    lockBtn.addEventListener('click', () => { state.toggleItemLocked(id); Audio_.tap(); renderBlacksmith(); });
    btnRow.appendChild(sellBtn);
    btnRow.appendChild(dismantleBtn);
    btnRow.appendChild(lockBtn);
    card.appendChild(btnRow);
    content.appendChild(card);
  }
}
