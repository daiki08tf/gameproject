import {renderRegionalRumorBoard} from './regionalRumorBoard.js';
import {renderRegionalSagaBoard} from './regionalSagaBoard.js';
import { CHAPTERS, trailView, finalStageOf } from '../data/stages.js';
import { getItem, RARITY } from '../data/equipment.js';
import { regionalLootSources, regionalClearCandidates, regionalLootCount } from '../data/regionalLoot.js';
import { renderRegionalRewardRows } from './regionalForge.js';
import { renderRegionalCommissionBoard, regionalCommissionHint } from './regionalCommissionBoard.js';
import { renderRegionalChallengeBoard, regionalChallengeRewardHint } from './regionalChallengeBoard.js';
import {renderRegionalDevelopmentBoard} from './regionalDevelopmentBoard.js';
import { regionalCompanionRegion, REGIONAL_COMPANION_REGIONS, regionalTrailSpecies, REGIONAL_VARIANT } from '../data/regionalCompanions.js';
import { journeyName } from '../data/worldVeil.js';
import { buildSecretRealmStage } from '../data/secretRealms.js';
import { buildRiftStage } from '../data/riftStages.js';
import { riftDanger, riftReward } from '../data/riftKeys.js';
import { world3EventStageByFlag } from '../data/world3EventStages.js';
import { EIGHTH_KEY_STAGES, eighthKeyProgress } from '../data/phase9EighthKey.js';
import { state } from '../state.js';
import { Audio_ } from '../audio.js';
import { rollBlessingChoices } from '../data/blessings.js';
import { KEY_DUNGEON_TYPES } from '../data/world2.js';
import { world2KeyStageDescriptor } from '../data/world2Stages.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { knownObservedBranchesForPrimeRegion } from '../data/observedBranchDiscovery.js';
import { observedBranchStageProgress, observedBranchHuntTargets, buildObservedBranchStage } from '../data/observedBranchStages.js';
import { observedBranchById } from '../data/observedBranches.js';
import { huntUniquesForChapter } from '../data/huntUniques.js';
import { ROAMERS, roamersForChapter } from '../data/roamers.js';
import { HUNT_LAYER } from '../data/balance.js';
import { SETTLEMENT_MATERIALS } from '../data/settlement.js';
import { FIELD_ABILITIES, requiredFieldAbilityIds } from '../data/fieldAbilities.js';

export function isStageDiscovered(chapter, stage, stageIndex) {
  if (!chapter || !stage) return false;
  if (stage.branch || stage.bounty) return !stage.requires || state.isStageCleared(stage.requires);
  if (stageIndex === 0) return true;
  const previousMainStage = chapter.stages.slice(0, stageIndex).filter(candidate => !candidate.branch && !candidate.bounty).at(-1);
  return !!previousMainStage && state.isStageCleared(previousMainStage.id);
}

function renderEighthKeyStages(list,onPick){
  if(!state.phase9NextWorldUnlocked?.())return;
  const progress=eighthKeyProgress(id=>state.isStageCleared(id));
  const h=document.createElement('div');h.className='section-heading';h.textContent=`第八鍵観測路　—　${progress.cleared}/${progress.total}`;list.appendChild(h);
  const intro=document.createElement('div');intro.className='stage-card boss';intro.innerHTML=`<div><div class="name">存在しない第八鍵</div><div class="rec">5地域MASTERで観測された人工的な境界。3つの高難度区画を突破すると、未知の世界層へ接触できる。</div></div><div class="cleared">${progress.open?'OPEN':'LOCKED'}</div>`;list.appendChild(intro);
  for(const def of EIGHTH_KEY_STAGES){
    const unlocked=!def.requires||state.isStageCleared(def.requires),cleared=state.isStageCleared(def.id),stage=unlocked?buildSecretRealmStage(def.id):null;
    const card=document.createElement('div');card.className='stage-card branch'+(!unlocked?' locked':'')+(def.final?' boss':'');
    card.innerHTML=`<div><div class="name">${unlocked?(def.final?'':'◇ ')+def.name:'?????'}</div><div class="rec">${unlocked?`推奨Lv ${stage.recLevel} / ${def.modifier.desc}`:'直前の第八鍵区画を突破すると観測可能'}</div></div><div class="cleared">${cleared?'CLEAR':unlocked?(def.final?'BOSS':'→'):'LOCKED'}</div>`;
    if(unlocked)card.addEventListener('click',()=>{Audio_.tap();onPick(stage);});list.appendChild(card);
  }
  if(progress.open){const open=document.createElement('div');open.className='stage-card boss';open.innerHTML='<div><div class="name">WORLD LAYER CONTACT</div><div class="rec">零号門が開いた。直線的な建造物、規則的な光、機械文明の信号を明確に観測。次世界「機界」への接続座標を確立した。</div></div><div class="cleared">NEW</div>';list.appendChild(open);}
}

function renderWorld2StageSelect(onPick){
  document.getElementById('chapterTitle').textContent='発見された分岐';
  const list=document.getElementById('stageList');list.innerHTML='';
  const refresh=()=>renderWorld2StageSelect(onPick);
  const head=document.createElement('div');head.className='stage-card boss';head.innerHTML=`<div><div class="name">世界の外側へ続く道</div><div class="rec">鍵穴、探索で得た縁と手掛かり、深淵で発見した異界、境界異常をまとめて確認する。</div></div>`;list.appendChild(head);
  renderEighthKeyStages(list,onPick);
  const keyHeading=document.createElement('div');keyHeading.className='section-heading';keyHeading.textContent=`境界鍵路　—　鍵片 ${state.world2KeyFragments?.()||0}`;list.appendChild(keyHeading);
  const progress=state.world2Progress?.()||0,visibility=state.world2RealmVisibility?.()||{};
  for(const def of Object.values(KEY_DUNGEON_TYPES)){
    if(progress<def.minProgress)continue;
    const count=Math.max(0,state.data.world2?.keys?.[def.id]||0),stage=world2KeyStageDescriptor(def.id);if(!stage)continue;
    const card=document.createElement('div');card.className='stage-card branch';
    let displayName=stage.name;if(def.id==='celestial'&&visibility.heaven==='hidden')displayName='？？？';if(def.id==='infernal'&&visibility.underworld==='hidden')displayName='？？？';if(def.id==='anomaly'&&visibility.modern!=='hint')displayName='鍵界・？？？？';
    const identity=stage.world3Identity?` / ${stage.world3Identity}`:'';
    const goal=stage.world3Goal?`<br><span style="opacity:.8">${stage.world3Goal}</span>`:'';
    card.innerHTML=`<div><div class="name">${displayName}${identity}</div><div class="rec">推奨Lv ${stage.recLevel} / 所持鍵 ${count} / 作成: 鍵片${def.fragmentCost}${goal}</div></div><div class="cleared">${state.isStageCleared(stage.id)?'CLEAR':''}</div>`;
    const actions=document.createElement('div');actions.style.cssText='display:flex;gap:5px;flex-wrap:wrap;margin-top:5px';
    const forge=document.createElement('button');forge.className='btn-sub';forge.textContent='鍵を作る';forge.disabled=(state.world2KeyFragments?.()||0)<def.fragmentCost;forge.addEventListener('click',ev=>{ev.stopPropagation();Audio_.tap();state.world2ForgeKey(def.id);refresh();});actions.appendChild(forge);
    const enter=document.createElement('button');enter.className='btn-main';enter.textContent='挑む';enter.disabled=count<=0;enter.addEventListener('click',ev=>{ev.stopPropagation();Audio_.tap();onPick(stage);});actions.appendChild(enter);
    card.firstElementChild.appendChild(actions);list.appendChild(card);
  }
  const discoveries=(state.world2Discoveries?.()||[]).filter(d=>!d.regionalRumor&&!d.regionalSaga);
  if(discoveries.length){
    const h=document.createElement('div');h.className='section-heading';h.textContent='旅で得た縁と手掛かり';list.appendChild(h);
    for(const d of discoveries){
      const stage=world3EventStageByFlag(d.id);
      const card=document.createElement('div');card.className='stage-card branch';
      const playable=!!stage;
      card.innerHTML=`<div><div class="name">✦ ${d.name}</div><div class="rec">${d.hint||'探索中に得た手掛かり。'}${playable?` / 推奨Lv ${stage.recLevel}`:''}</div></div><div class="cleared">${playable&&state.isStageCleared(stage.id)?'CLEAR':playable?'→':''}</div>`;
      if(playable){const actions=document.createElement('div');actions.style.cssText='display:flex;gap:5px;flex-wrap:wrap;margin-top:5px';const enter=document.createElement('button');enter.className='btn-main';enter.textContent=state.isStageCleared(stage.id)?'もう一度調べる':'手掛かりを追う';enter.addEventListener('click',ev=>{ev.stopPropagation();Audio_.tap();onPick(buildSecretRealmStage(stage.id));});actions.appendChild(enter);card.firstElementChild.appendChild(actions);}
      list.appendChild(card);
    }
  }
  const visibleSites=(state.explorationSites||[]).map(site=>({site,p:state.explorationProgress?.(site.id)})).filter(x=>x.p&&x.p.state!=='hidden');
  if(visibleSites.length){const h=document.createElement('div');h.className='section-heading';h.textContent='深淵で発見した異界';list.appendChild(h);}
  for(const {site,p} of visibleSites){
    const card=document.createElement('div');card.className='stage-card branch';const title=p.unlocked&&site.realm?site.realmName:site.discoveredName;const clue=site.fragmentsRequired?`手掛かり ${p.fragments}/${site.fragmentsRequired}`:(p.inspected?'調査済み':'未調査');
    card.innerHTML=`<div><div class="name">${title}</div><div class="rec">${clue}${site.finalGoal?' / 七つの鍵穴を持つ最終目標':''}</div></div><div class="cleared">${p.unlocked?'→':'LOCKED'}</div>`;
    const actions=document.createElement('div');actions.style.cssText='display:flex;gap:5px;flex-wrap:wrap;margin-top:5px';
    if(!p.inspected){const inspect=document.createElement('button');inspect.className='btn-sub';inspect.textContent='調べる';inspect.addEventListener('click',ev=>{ev.stopPropagation();if(state.inspectExplorationSite?.(site.id)){Audio_.tap();refresh();}});actions.appendChild(inspect);}
    if(p.unlocked&&site.realm){const enter=document.createElement('button');enter.className='btn-main';enter.textContent='異界へ入る';enter.addEventListener('click',ev=>{ev.stopPropagation();Audio_.tap();onPick(buildSecretRealmStage(site.realm.id));});actions.appendChild(enter);}
    card.firstElementChild.appendChild(actions);list.appendChild(card);
  }
  const riftKeys=state.riftKeys?.()||[];
  if(riftKeys.length){const h=document.createElement('div');h.className='section-heading';h.textContent=`裂界鍵 — 所持 ${riftKeys.length}本`;list.appendChild(h);}
  for(const key of riftKeys){
    const stage=buildRiftStage(key);if(!stage)continue;
    const card=document.createElement('div');card.className='stage-card branch';card.dataset.stageId=stage.id;
    const body=document.createElement('div');body.style.cssText='min-width:0;overflow-wrap:anywhere';
    const name=document.createElement('div');name.className='name';name.textContent=stage.name;
    const rec=document.createElement('div');rec.className='rec';rec.textContent=`推奨Lv ${stage.recLevel} / 目標IP ${stage.itemPowerTarget} / 出撃時にこの鍵を1本消費`;
    const enter=document.createElement('button');enter.className='btn-main';enter.textContent='裂界へ挑む';
    enter.addEventListener('click',()=>{Audio_.tap();onPick(stage);});
    body.append(name,rec,enter);card.appendChild(body);list.appendChild(card);
  }
}

// CLR-21 — appends the one authored, playable Observed Branch (currently
// only 王樹領・深緑の森, tied to Chapter 2) beneath its Prime chapter's own
// Stage list, once its existing CP4 discovery is satisfied. Branch Stage
// unlock/clear comes entirely from the existing stageProgress/isStageCleared
// authority via observedBranchStageProgress() — this function only renders.
// Cards are always appended after the chapter's own stage cards so
// stageFirstNavigationUi.js's index-based decoration of ordinary stage cards
// is unaffected.
function renderObservedBranchStageCards(chapter, list, onPick) {
  const branches = knownObservedBranchesForPrimeRegion(
    { chapterId: chapter.id, chapterNum: chapter.num },
    { discoveries: state.data.world2?.discoveries || {} },
  );
  for (const branch of branches) {
    const progress = observedBranchStageProgress(branch.id, { isStageCleared: id => state.isStageCleared(id) });
    if (!progress.stages.length) continue;
    const heading = document.createElement('div');
    heading.className = 'section-heading';
    heading.textContent = `◈ ${branch.observedLabel || branch.name}`;
    list.appendChild(heading);
    for (const stageInfo of progress.stages) {
      if (!stageInfo.unlocked) {
        const locked = document.createElement('div');
        locked.className = 'stage-card locked';
        locked.innerHTML = `<div><div class="name">？？？</div><div class="rec">直前のStageをクリアすると開放</div></div><div class="cleared">LOCKED</div>`;
        list.appendChild(locked);
        break; // later Branch Stages stay unrendered until reached, like ordinary chapters.
      }
      const stage = buildObservedBranchStage(stageInfo.id);
      const card = document.createElement('div');
      card.className = 'stage-card' + (stageInfo.boss ? ' boss' : '');
      card.dataset.stageId = stage.id;
      card.dataset.stageState = stageInfo.cleared ? 'clear' : 'next';
      const icon = stageInfo.boss ? '' : '◈ ';
      card.innerHTML = `<div><div class="name">${icon}${stage.name}</div><div class="rec">推奨Lv ${stage.recLevel}</div></div><div class="cleared">${stageInfo.cleared ? 'CLEAR' : stageInfo.boss ? 'BOSS' : ''}</div>`;
      card.addEventListener('click', () => { Audio_.tap(); onPick(buildObservedBranchStage(stageInfo.id)); });
      list.appendChild(card);
    }
    if (progress.cleared) {
      const huntHeading = document.createElement('div');
      huntHeading.className = 'section-heading';
      huntHeading.textContent = 'Branch Hunt — 周回先';
      list.appendChild(huntHeading);
      const roleLabels = { ecology: '生態巡回', deep: '深部巡回', boss: 'Boss再戦' };
      const targets = observedBranchHuntTargets(branch.id, { isStageCleared: id => state.isStageCleared(id) });
      for (const target of targets) {
        const hunt = document.createElement('div');
        hunt.className = 'stage-card branch' + (target.role === 'boss' ? ' boss' : '');
        hunt.dataset.stageId = target.stageId;
        hunt.dataset.stageState = 'next';
        const huntElite = HUNT_LAYER.BRANCH_ELITE_CHANCE[target.role] ?? 0.2;
        hunt.innerHTML = `<div><div class="name">${roleLabels[target.role]}：${target.name}</div><div class="rec">推奨Lv ${target.recLevel} / 戦利品候補 ${target.dropTable.length}種 / エリート${Math.round(huntElite * 100)}%・ドロップ×${HUNT_LAYER.BRANCH_DROP_MULT}</div></div><div class="cleared">${target.role === 'boss' ? 'BOSS' : '→'}</div>`;
        hunt.addEventListener('click', () => { Audio_.tap(); onPick({ ...buildObservedBranchStage(target.stageId), hunt: true, huntEliteChance: huntElite, dropMult: HUNT_LAYER.BRANCH_DROP_MULT }); });
        list.appendChild(hunt);
      }
    }
  }
}

export function renderStageSelect(chapterIndex, onPick) {
  if(chapterIndex==='world2'||chapterIndex==='world3-branches'){renderWorld2StageSelect(onPick);return;}
  const chapter = CHAPTERS[chapterIndex];
  document.getElementById('chapterTitle').textContent = journeyName(chapter);
  // Read-only presentation marker so unrelated screens (e.g. contentPackIVD.js's
  // Branch anchor cards) can tell which Chapter's Stage list is showing without
  // parsing display text. Idempotent write — same value is a no-op.
  const screenEl = document.getElementById('stageSelectScreen');
  if (screenEl && screenEl.dataset.chapterNum !== String(chapter.num)) screenEl.dataset.chapterNum = String(chapter.num);
  const list = document.getElementById('stageList');
  list.innerHTML = '';
  if (/^ch\d+$/.test(chapter.id)){renderRegionalCommissionBoard(list,chapter.num);renderRegionalChallengeBoard(list,chapter,onPick);renderRegionalDevelopmentBoard(list,chapter.num);renderRegionalRumorBoard(list,chapter.num);renderRegionalSagaBoard(list,chapter.num);}
  chapter.stages.forEach((stage, stageIndex) => {
    if (!isStageDiscovered(chapter, stage, stageIndex)) return;
    const cleared = state.isStageCleared(stage.id);
    // Session 8 — Stage単位の探索門。深い層ほど仲間の探索能力が要る。
    // requiresField：持っていなければ「道があるが進めない」鍵付きカード。
    // climateGate ：Stage自体が気象の門を持つ（離宮の宝物庫など）。
    if (stage.requiresField && !(state.fieldAbilityAvailable?.(stage.requiresField) ?? false)) {
      const card = document.createElement('div');
      card.className = 'stage-card locked' + (stage.boss ? ' boss' : '');
      const missing = (requiredFieldAbilityIds(stage.requiresField) || [stage.requiresField]).map((a) => FIELD_ABILITIES[a]?.label || a).join('／');
      card.innerHTML = `<div><div class="name">${stage.name}</div><div class="rec">${stage.fieldHint || '先へ進む術がない。'}${missing ? `<br>必要: ${missing}` : ''}</div></div><div class="cleared">LOCKED</div>`;
      list.appendChild(card);
      return;
    }
    if (stage.climateGate) {
      const gateState = state.climateGateState?.(stage.climateGate, chapter) || 'open';
      if (gateState !== 'open') {
        const card = document.createElement('div');
        card.className = 'stage-card locked' + (stage.boss ? ' boss' : '');
        card.innerHTML = `<div><div class="name">${gateState === 'waiting' ? stage.name : '？？？'}</div><div class="rec">${stage.fieldHint || '今は道がない。天気か時間帯が違えば、あるいは。'}</div></div><div class="cleared">${gateState === 'waiting' ? 'SEALED' : '…'}</div>`;
        list.appendChild(card);
        return;
      }
    }
    const card = document.createElement('div');
    card.className = 'stage-card' + (stage.boss ? ' boss' : '') + (stage.branch ? ' branch' : '') + (stage.bounty ? ' bounty' : '');
    card.dataset.stageId = stage.id;
    const sub = stage.bounty ? `${stage.bountyRank}級賞金首 / 推奨Lv ${stage.recLevel}` : `推奨Lv ${stage.recLevel}`;
    card.innerHTML = `<div><div class="name">${stage.name}</div><div class="rec">${sub}</div></div><div class="cleared">${cleared ? 'CLEAR・巡回' : stage.boss ? 'BOSS' : ''}</div>`;
    // クリア済みStageの再挑戦＝Hunt（巡回）：エリート出現＋ドロップ倍率UP。
    // 進行中の初回挑戦（Story）とは報酬・敵構成が明示的に異なる。
    card.addEventListener('click', () => { Audio_.tap(); onPick(cleared ? { ...stage, hunt: true, huntEliteChance: HUNT_LAYER.STORY_ELITE_CHANCE, dropMult: HUNT_LAYER.STORY_DROP_MULT } : stage); });
    list.appendChild(card);
  });
  renderObservedBranchStageCards(chapter, list, onPick);
  const trail = trailView(chapter, finalStageOf(chapter), state.data);
  if (trail) {
    const summary = document.createElement('div');
    summary.id = 'chapterTrailSummary';
    const title = document.createElement('strong');
    title.textContent = '探索手帳　' + trail.entries.filter(Boolean).length + '/6　隠し道 ' +
      (Number(!!(trail.marks & 1)) + Number(!!(trail.marks & 2))) + '/2　地域装備 ' + regionalLootCount(trail.lootMask) + '/6';
    const hint = document.createElement('p');
    hint.textContent = trail.sanctumUnlocked
      ? '秘境：' + trail.sanctum.label + (trail.marks & 4 ? '（制覇済み）' : '（未踏）') +
        '。章ボスの再戦画面から挑戦できます。'
      : '秘境：？？？　両方の隠し道と章ボスを制覇すると開放。';
    summary.append(title, hint);
    list.appendChild(summary);
  }
}

let currentBlessingChoices = [];
let selectedBlessingId = null;

function renderTrailChoice(stage) {
  document.getElementById('trailChoicePanel')?.remove?.();
  const chapter = CHAPTERS.find(c => c.stages.some(s => s.id === stage.id));
  const trail = trailView(chapter, stage, state.data);
  if (!trail) return;
  const panel = document.createElement('div');
  panel.id = 'trailChoicePanel';
  const title = document.createElement('strong');
  title.textContent = trail.name + '　手がかり ' + trail.clues + '/3';
  const hint = document.createElement('p');
  hint.textContent = trail.clues < 3 ? 'この章の本編をクリアして隠し道を探そう。再戦でも集まる。'
    : '踏破済みのステージで隠し道を選べます。';
  panel.append(title, hint);
  const lootHint = document.createElement('p');
  const companionHint = document.createElement('p');
  const commissionHint = document.createElement('p');
  const paintLoot = () => {
    const species = trail.open && stage.hunt && trail.paths.some(p=>p.id===stage.trailChoice)
      ? regionalTrailSpecies(chapter.num,stage.trailChoice) : null;
    companionHint.textContent=species
      ? '地域勧誘：'+species.name+' 基礎'+Math.round(species.recruit.baseChance*100)+'% ／ 銀紋個体出現 '+Math.round(species.regionalTrail.variantChance*100)+'%'
      : '隠し道・秘境の勝利で地域限定の仲間を追加勧誘できます。';
    commissionHint.textContent=regionalCommissionHint(chapter.num,species?stage.trailChoice:null);
    const candidates = regionalClearCandidates(chapter, stage, trail, {pathId: stage.hunt ? stage.trailChoice : null});
    lootHint.textContent = !state.isStageCleared(stage.id)
      ? '地域固有装備は本編クリア後の再戦で入手できます。'
      : '今回の追加報酬：' + candidates.map(row => getItem(row.id).name + ' ' +
        (row.chance === 1 ? '初入手確定' : Math.round(row.chance * 100) + '%')).join(' ／ ');
  };
  paintLoot();
  if (trail.open && stage.hunt) {
    const previousChoice = stage.trailChoice;
    const select = document.createElement('select');
    select.setAttribute('aria-label', '隠し道を選ぶ');
    select.add(new Option('通常の巡回', ''));
    for (const path of trail.paths) {
      const mark = trail.marks & path.bit ? '踏破済' : '未踏';
      select.add(new Option((path.id === 'sanctum' ? '秘境：' : '') + path.label + '・' + path.foe +
        '　魔石 +' + (path.stones + (mark === '未踏' ? path.firstBonus || 0 : 0)) + '　' + mark, path.id));
    }
    if (trail.paths.some(path => path.id === previousChoice)) select.value = previousChoice;
    const paint = () => {
      stage.trailChoice = select.value;
      paintLoot();
      const path = trail.paths.find(p => p.id === select.value);
      if (path?.id === 'sanctum') {
        const first = !(trail.marks & 4);
        hint.textContent = path.lore + '　守護者：' + path.foe + '（' + path.style + '）' +
          '。HP ×' + path.hp + '／攻撃 ×' + path.atk + '／防御 ×' + path.def + '／速度 ×' + path.spd +
          '。守護者と章ボスを倒すと魔石 +3' + (first ? '・初制覇で魔石 +6 と ' +
          SETTLEMENT_MATERIALS[path.material].name + ' ' + path.materialCount + '（施設補正前）' : '') + '。';
      } else {
        hint.textContent = path
          ? path.foe + 'が先に出現。HP ×' + path.hp + '／攻撃 ×' + path.atk + '。ステージ勝利で魔石を獲得。再挑戦でも同じ道を通ります。'
          : trail.lore + ((trail.marks & 3) === 3 ? '　両道制覇済み' : '　両道の初制覇で魔石 +3。');
      }
    };
    select.addEventListener('change', paint);
    paint();
    panel.appendChild(select);
  }
  panel.append(lootHint,companionHint,commissionHint);
  const journal = document.createElement('details');
  const heading = document.createElement('summary');
  const found = trail.entries.filter(Boolean).length;
  const records = CHAPTERS.filter(ch => /^ch\d+$/.test(ch.id)).map(ch => state.data.trailJournal?.[ch.id]);
  const completed = records.filter(entry => (entry?.marks & 3) === 3).length;
  const sanctums = records.filter(entry => entry?.marks & 4).length;
  heading.textContent = 'この章の探索記録 ' + found + '/6　両道制覇 ' + completed + '章　秘境制覇 ' + sanctums + '/48';
  journal.appendChild(heading);
  trail.entries.forEach((entry, i) => {
    const line = document.createElement('p');
    line.textContent = (i + 1) + '. ' + (entry || '未発見');
    journal.appendChild(line);
  });
  const progress = document.createElement('p');
  progress.textContent = trail.sanctumUnlocked
    ? '秘境：' + trail.sanctum.label + (trail.marks & 4 ? '（制覇済み）' : '（未踏）') +
      (stage.id !== trail.finalStageId ? '　章ボスの再戦で挑戦できます。' : '')
    : '秘境：？？？　両道制覇と章ボス撃破で開放。';
  const journalReward = document.createElement('p');
  journalReward.textContent = found === 6 ? '探索記録完成済み。' :
    '隠し道または秘境を選ぶと未発見の記録を優先。6件そろえると魔石 +3（初回のみ）。';
  journal.append(progress, journalReward);
  panel.appendChild(journal);
  const lootJournal = document.createElement('details');
  const lootHeading = document.createElement('summary');
  const total = records.reduce((sum, record) => sum + regionalLootCount(record?.lootMask), 0);
  lootHeading.textContent = '地域装備記録 ' + regionalLootCount(trail.lootMask) + '/6　全章 ' + total + '/288';
  lootJournal.appendChild(lootHeading);
  for (const row of regionalLootSources(chapter.num)) {
    const item = getItem(row.id);
    const obtained = !!(trail.lootMask & row.bit);
    const hidden = row.key.startsWith('sanctum') && !trail.sanctumUnlocked && !obtained;
    const line = document.createElement('p');
    if (!hidden) line.style.color = RARITY[item.rarity].color;
    const chance = row.key === 'sanctum_gear' && !obtained ? '初入手確定' : Math.round(row.chance * 100) + '%';
    line.textContent = (obtained ? '入手済　' : '未入手　') + (hidden ? '？？？' : item.name + '（' + RARITY[item.rarity].label + (item.unique ? '・固有能力' : '') + '）') +
      '　' + row.label + ' ' + chance;
    lootJournal.appendChild(line);
  }
  const rareHint = document.createElement('p');
  rareHint.textContent = '再戦で自然出現したレア／エリートを倒して勝利すると、浅瀬・険路の装備いずれかを12%／6%で追加抽選（1戦1回、レア優先。浅瀬・険路選択時は専用抽選のみ）。入手記録は売却後も残ります。';
  lootJournal.appendChild(rareHint);
  panel.appendChild(lootJournal);
  const forgeStatus = state.regionalForgeStatus?.(chapter.num);
  if (forgeStatus) {
    const forgeJournal = document.createElement('details');
    const forgeHeading = document.createElement('summary');
    const pending = forgeStatus.rewards.filter(r => r.canClaim).length;
    forgeHeading.textContent = forgeStatus.region.name + 'セット 製作 ' + forgeStatus.crafted + '/3' +
      (pending ? '　報酬 ' + pending + '件' : '');
    forgeJournal.appendChild(forgeHeading);
    const forgeHint = document.createElement('p');
    forgeHint.textContent = '地域装備2・4・6種類を収集すると鍛冶屋「地域鍛造」でレシピ開放。発見した装備は素材に消費しません。';
    forgeJournal.appendChild(forgeHint);
    renderRegionalRewardRows(forgeJournal, chapter.num, () => renderTrailChoice(stage));
    panel.appendChild(forgeJournal);
  }
  const fauna=regionalCompanionRegion(chapter.num);
  if(fauna){
    const wildJournal=document.createElement('details'),heading=document.createElement('summary');
    const discovered=id=>!!state.data.companionCodex?.[id];
    const species=[...fauna.wild,...fauna.hybrids];
    const total=REGIONAL_COMPANION_REGIONS.reduce((sum,r)=>sum+[...r.wild,...r.hybrids].filter(s=>discovered(s.id)).length,0);
    heading.textContent='地域魔物記録 '+species.filter(s=>discovered(s.id)).length+'/5　全章 '+total+'/240';
    wildJournal.appendChild(heading);
    for(const s of fauna.wild){
      const line=document.createElement('p'),route=s.regionalTrail;
      const hidden=route.pathId==='sanctum'&&!trail.sanctumUnlocked&&!discovered(s.id);
      const entry=state.data.monsterCodex?.[s.enemyType]||{};
      line.textContent=route.label+'：'+(hidden?'？？？':s.name+'（'+s.roleName+'）')+'　'+(discovered(s.id)?'仲間化済':'未加入')+
        (hidden?'':'　基礎勧誘 '+Math.round(s.recruit.baseChance*100)+'% ／ 銀紋 '+(entry.regionalVariantRecruited?'仲間化済':entry.regionalVariantSeen?'遭遇済':'未発見'));
      wildJournal.appendChild(line);
    }
    for(const recipe of fauna.recipes){
      const line=document.createElement('p');
      const hidden=recipe.child.regionalHybrid.tier===2&&!trail.sanctumUnlocked&&!discovered(recipe.child.id);
      const names=recipe.parents.map(id=>species.find(s=>s.id===id)?.name||id);
      line.textContent=(hidden?'？？？':recipe.child.name)+'　'+(discovered(recipe.child.id)?'誕生済':'未発見')+
        ' ／ '+(hidden?'秘境開放後に判明':names.join(' × '));
      wildJournal.appendChild(line);
    }
    const explain=document.createElement('p');
    explain.textContent='銀紋個体はHP+10%、攻撃+5%。勧誘基礎率+'+Math.round(REGIONAL_VARIANT.captureBonus*100)+'pt、最低レア度が1段階上がります。通常の勧誘も維持。配合は牧場から。';
    wildJournal.appendChild(explain);
    panel.appendChild(wildJournal);
  }
  document.getElementById('confirmStageRewards').after(panel);
}

export function renderStageConfirm(stage) {
  renderTrailChoice(stage);
  document.getElementById('confirmStageName').textContent = stage.name;
  document.getElementById('confirmStageRec').textContent = stage.itemPowerTarget ? `推奨Lv ${stage.recLevel} / 目標IP ${stage.itemPowerTarget}` : `推奨Lv ${stage.recLevel}`;
  const rewardText = stage.bounty ? `討伐報酬: 経験値 ${stage.rewards.exp} / ゴールド ${stage.rewards.gold} / 初回討伐で固有の戦利品` : `クリア報酬: 経験値 ${stage.rewards.exp} / ゴールド ${stage.rewards.gold}${stage.firstClear ? '（初回クリアで装備入手）' : ''}`;
  document.getElementById('confirmStageRewards').textContent = rewardText;
  const modEl = document.getElementById('confirmModifiers');
  if(stage.regionalChallenge){const d=stage.regionalChallenge;modEl.textContent=d.label+'\n'+d.lore+'\n攻略：'+d.profile.counterHint+'\n報酬：'+regionalChallengeRewardHint(d);modEl.style.whiteSpace='pre-line';modEl.classList.remove('hidden');}
  else if(stage.raid){const tags=(stage.raidDangerTags||[]).join(' / ');modEl.textContent=`RAID PREPARATION\n危険: ${tags}\nMechanic: ${stage.raidMechanic}\n攻略ヒント: ${stage.raidCounterHint}\n報酬: ${stage.raidRewardHint}`;modEl.style.whiteSpace='pre-line';modEl.classList.remove('hidden');}
  else if(stage.isRift){const dangers=(stage.riftKey.dangers||[]).map(riftDanger).filter(Boolean).map(d=>d.name).join(' / ');modEl.textContent=`裂界：出撃時にこの鍵を1本消費（撤退・敗北でも戻りません）\n危険：${dangers||'なし'}\n報酬特性：${riftReward(stage.riftKey.reward)?.name||'通常'}`;modEl.style.whiteSpace='pre-line';modEl.classList.remove('hidden');}
  else if(stage.keyDungeon){modEl.textContent=`${stage.world3Identity||'境界鍵ダンジョン'}：出撃時に鍵を1本消費\n${stage.world3Goal||''}${stage.world3Goal?'\n':''}${stage.modifiers?.map(m=>`${m.name}（${m.desc}）`).join(' ／ ')||''}`;modEl.style.whiteSpace='pre-line';modEl.classList.remove('hidden');}
  else if(stage.worldEventStage){modEl.textContent=`探索分岐：${stage.modifiers?.map(m=>`${m.name}（${m.desc}）`).join(' ／ ')||stage.name}`;modEl.style.whiteSpace='pre-line';modEl.classList.remove('hidden');}
  else if(stage.secretRealm){modEl.textContent=`異界：${stage.abyssEra||stage.name}\n${stage.modifiers?.map(m=>`${m.name}（${m.desc}）`).join(' ／ ')||''}`;modEl.style.whiteSpace='pre-line';modEl.classList.remove('hidden');}
  else if (stage.bounty) {const hint = stage.bountyRewardHint ? ` ／ 戦利品の噂：${stage.bountyRewardHint}` : '';modEl.textContent = `手配書：${stage.rumor || '詳細不明'} ／ 特徴：${stage.bountyGimmick || '未知の強敵'}${hint}`;modEl.classList.remove('hidden');}
  else if (stage.isAbyss) {const lines = [];if (stage.abyssRoute) lines.push(`${stage.abyssRoute.name}：${stage.abyssRoute.risk} ／ ◆ ${stage.abyssRoute.reward}`);if (stage.modifiers?.length) lines.push(`環境：${stage.modifiers.map(m => `${m.name}（${m.desc}）`).join(' ／ ')}`);if (stage.abyssPacts?.length) lines.push(`盟約：${stage.abyssPacts.map(p => p.name).join(' ／ ')}　危険度${stage.abyssPactDanger}`);modEl.textContent = lines.join('\n');modEl.style.whiteSpace = 'pre-line';modEl.classList.toggle('hidden', lines.length === 0);}
  else if (stage.observedBranch) {const label = stage.observedBranchLabel || '観測分岐';modEl.textContent = `${label}\nPrime世界とは異なる歴史が観測されている。`;modEl.style.whiteSpace = 'pre-line';modEl.classList.remove('hidden');}
  else {modEl.textContent = '';modEl.classList.add('hidden');}
  // Hunt（巡回）モードは Stage 種別と直交するため、既存の種別表示に
  // 追記する形で明示する（Story＝初回進行、Hunt＝周回ファーミングの
  // 棲み分けを、出撃前に読めるようにする）。
  if (stage.hunt) {
    const elitePct = Math.round((stage.huntEliteChance || 0) * 100);
    modEl.textContent = `${modEl.textContent ? modEl.textContent + '\n' : ''}巡回モード：エリート出現率${elitePct}% ／ ドロップ率×${stage.dropMult || 1}（Elite撃破でEXP・Gold UP）`;
    modEl.style.whiteSpace = 'pre-line'; modEl.classList.remove('hidden');
  }
  // 呪い巡回（Cursed Hunt）：巡回にだけ出る任意のリスク・リターン。
  // ONで被ダメージUP、引き換えにドロップ・Elite密度・EXP/Goldが上がる。
  const cursedBtn = document.getElementById('confirmCursedBtn');
  if (cursedBtn) {
    const paint = () => {
      cursedBtn.textContent = stage.cursed
        ? `呪い巡回：ON（被ダメージ×${HUNT_LAYER.CURSED_DMG_TAKEN_MULT} ／ ドロップ×${HUNT_LAYER.CURSED_DROP_BONUS} ／ エリート+${Math.round(HUNT_LAYER.CURSED_ELITE_BONUS * 100)}%）`
        : '呪い巡回：OFF（危険を引き受けて報酬を増やす）';
    };
    cursedBtn.classList.toggle('hidden', !stage.hunt);
    cursedBtn.onclick = stage.hunt ? () => { Audio_.tap(); stage.cursed = !stage.cursed; paint(); } : null;
    paint();
  }
  // 出撃前情報：何と戦うか（wave構成から敵名×数）と手持ちのどうぐを
  // 確認画面に出す。「準備→挑戦」の判断材料を与え、敵の姿を見てから
  // 道具を買いに戻る・装備を組み直す、というプレイループを作る。
  const intelEl = document.getElementById('confirmIntel');
  const intelLines = [];
  if (Array.isArray(stage.waves) && stage.waves.length > 0) {
    const parts = stage.waves.map((w) => {
      const name = ENEMY_TYPES[w.type]?.name || w.type;
      return `${name}×${w.count}`;
    });
    intelLines.push(`出現予測：${parts.join('、')}`);
  }
  const owned = state.ownedConsumables();
  if (owned.length > 0) intelLines.push(`所持どうぐ：${owned.map((o) => `${o.item.name}×${o.count}`).join('、')}`);
  else intelLines.push('どうぐは未所持（鍛冶屋の「道具」タブで準備できる）');
  // 巡回の追撃対象を明示する：この章で狙える固有装備と、目撃例のある
  // 名もなき強敵。未入手/未発見は？？？表示で「何かいる」期待だけ残す。
  if (stage.hunt) {
    const branchChapter = Number((observedBranchById(stage.observedBranchId)?.primeRegionRef?.chapterId || '').replace('ch', ''));
    const chapterNum = Number(/^(\d+)-\d+$/.exec(stage.id || '')?.[1]) || branchChapter || 1;
    const pool = huntUniquesForChapter(Number(chapterNum));
    if (pool.length) {
      intelLines.push(`狙える固有：${pool.map((i) => state.ownsItem(i.id) ? i.name : '？？？').join(' ／ ')}`);
    }
    const codex = state.data.monsterCodex || {};
    const roamers = roamersForChapter(Number(chapterNum));
    if (roamers.length) {
      intelLines.push(`強敵の目撃情報：${roamers.map((id) => codex[`roamer:${id}`]?.seen ? `${ROAMERS[id].name}（遭遇済）` : '？？？').join(' ／ ')}`);
    }
  }
  if (intelLines.length > 0) {
    intelEl.textContent = intelLines.join('\n');
    intelEl.style.whiteSpace = 'pre-line';
    intelEl.classList.remove('hidden');
  } else {
    intelEl.textContent = '';
    intelEl.classList.add('hidden');
  }
  const blessingRow = document.getElementById('confirmBlessingRow');
  if (stage.isAbyss) {currentBlessingChoices = rollBlessingChoices(3);selectedBlessingId = null;blessingRow.classList.remove('hidden');renderBlessingChoices(blessingRow);} else {currentBlessingChoices = [];selectedBlessingId = null;blessingRow.innerHTML = '';blessingRow.classList.add('hidden');}
}

function renderBlessingChoices(row) {
  row.innerHTML = '<div class="section-heading">出撃前の加護（1つ選択・任意・この階限り）</div>';
  for (const b of currentBlessingChoices) {const el = document.createElement('div');el.className = 'pick-row' + (selectedBlessingId === b.id ? ' selected' : '');el.innerHTML = `<div><div class="item-name">${b.name}</div><div class="item-stats">${b.desc}</div></div><button>${selectedBlessingId === b.id ? '選択中' : '選ぶ'}</button>`;el.querySelector('button').addEventListener('click', () => {selectedBlessingId = selectedBlessingId === b.id ? null : b.id;renderBlessingChoices(row);});row.appendChild(el);}
}

export function getSelectedBlessingId() { return selectedBlessingId; }
