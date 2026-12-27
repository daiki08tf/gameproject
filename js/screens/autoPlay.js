import { recoveryStep } from './autoRecovery.js';
import { decide, editRules, profile, remember } from './autoTactics.js';
import { session, addResult, summary, handleGear, beginCamp, collectCamp } from './autoRewards.js';
import { nextStageAfter } from '../data/resultNextStage.js';
import { state } from '../state.js';

// One decision per turn. The existing command handler owns combat and rewards.
export function chooseCommand(engine, selected, plan='balanced', rules) {
  const enemies = engine.aliveEnemies;
  if (!enemies.length || engine.over) return null;
  const target = enemies.find(e => e.id === selected) ||
    enemies.reduce((a,b) => a.hp <= b.hp ? a : b);
  const options = [];
  for (const kind of ['skill','spell']) {
    const list = kind === 'skill' ? engine.availableSkills() : engine.availableSpells();
    for (const tech of list) {
      if (tech.goldCostPct != null || tech.goldCostFlat != null) continue;
      if (!['damage','heal'].includes(tech.type) || !engine._probeTechnique(kind,tech.id).ok) continue;
      options.push({ tech, command: { type: kind, techId: tech.id, targetId: target.id } });
    }
  }
  if (plan === 'custom') return decide(engine,target,options,rules ?? profile(state).rules,state);
  if (plan !== 'rush' && engine.player.hp <= engine.player.maxHp * (plan === 'safe' ? 0.7 : 0.4)) {
    const heal = options.find(o => o.tech.type === 'heal');
    if (heal) return heal.command;
  }
  const attacks = options.filter(o => o.tech.type === 'damage' && (plan !== 'save' || !o.tech.mpCost));
  const group = enemies.length > 1 && attacks.find(o => o.tech.target === 'allEnemies');
  // Score usable attacks without consuming RNG or mutating combat state.
  const stat = t => engine.techniqueStat?.(t) ?? (t.magic ? engine.player.mag : engine.player.atk) ?? 1;
  function score({tech:t}) {
    const bonus = t.targetBonus ? engine._targetBonusPower?.(t.targetBonus,target) || 0 : 0;
    const raw = stat(t) * ((t.power ?? 1) + bonus) * (t.hits || 1);
    const useful = t.target === 'allEnemies' ? raw : Math.min(raw,target.hp ?? Infinity);
    return useful / (1 + (t.mpCost || 0) * (plan === 'rush' ? 0 : 0.012));
  }
  const pool = group ? attacks.filter(o=>o.tech.target==='allEnemies') : attacks;
  const burst = target.boss || target.elite || plan === 'rush';
  const pick = !burst ? pool[0] : pool.reduce((best,o)=>!best || score(o)>score(best) ? o : best,null);
  // Allow utility buffs to refresh every third round even in a physical loadout.
  if (!group && pick?.tech.magic && pick.tech.target === 'enemy' &&
      stat(pick.tech) * pick.tech.power * (pick.tech.hits || 1) < engine.player.atk * 0.75 &&
      (!pick.tech.selfBuff || engine.round % 3 !== 0)) {
    return { type: 'attack', targetId: target.id };
  }
  return pick?.command || { type: 'attack', targetId: target.id };
}

function ordinary(s) {
  return s && !s.branch && !s.isAbyss && !s.isRift && !s.secretRealm &&
    !s.arenaTraining && !s.settlementDefenseIncidentId && !s.cursed;
}

export function destination(mode, stage, result, next, chapter, cleared) {
  if (!result?.cleared || result.retreated || result.world2?.event || !ordinary(stage) ||
      !/^ch\d+$/.test(chapter?.id) || !chapter.stages.some(s => s.id === stage.id && ordinary(s))) return null;
  if (mode === 'repeat' && cleared) return 'resultRetryBtn';
  if (mode === 'forward' && !stage.hunt && ordinary(next) && !next.hunt &&
      chapter.stages.some(s => s.id === next.id && ordinary(s))) return 'resultNextBtn';
  return null;
}

export function installAutoPlay(battle) {
  const byId = id => document.getElementById(id);
  const screen = byId('textBattleScreen');
  const results = byId('resultScreen');
  const select = document.createElement('select');
  select.id = 'tbAutoMode';
  select.setAttribute('aria-label', 'オート設定');
  select.style.cssText = 'width:86px;min-height:36px;font-size:13px;background:#191c22;color:#f2d398;border:1px solid #977547;border-radius:4px;flex:none';
  for (const [value, label] of [['off','手動'],['battle','自動戦闘'],['forward','自動進行'],['repeat','自動周回']]) {
    select.add(new Option(label, value));
  }
  byId('tbStageName').style.cssText = 'min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  byId('tbEnemyRemainText').before(select);
  const cancel = document.createElement('button');
  cancel.className = 'btn-sub';
  cancel.id = 'resultAutoStop';
  cancel.style.cssText = 'display:none;width:100%;margin-bottom:8px';
  byId('resultTitle').after(cancel);
  const config = document.createElement('button');
  config.id = 'tbAutoSettings';
  config.className = 'btn-sub';
  config.style.cssText = 'flex:none;min-width:46px;padding:4px;min-height:36px;font-size:13px';
  config.setAttribute('aria-label','戦闘速度と作戦の設定');
  byId('tbEnemyRemainText').before(config);
  const panel = document.createElement('dialog');
  panel.style.cssText = 'background:#161b24;color:#eee4cf;padding:18px;border:1px solid #aa8a55;border-radius:8px;width:min(330px,90vw);max-height:86dvh;overflow:auto;margin:auto';
  panel.innerHTML = `<form method="dialog" style="display:grid;gap:14px;font-size:14px">
    <strong style="color:#f2d398;font-size:18px">オート設定</strong>
    <label>戦闘速度 <select name="pace"><option value="1">1倍</option><option value="2">2倍</option><option value="5">5倍</option><option value="10">10倍</option></select></label>
    <label>作戦 <select name="plan"><option value="balanced">バランス</option><option value="rush">全力攻撃</option><option value="save">MP温存</option><option value="safe">生存優先</option><option value="custom">職業別カスタム</option></select></label>
    <section data-tactics hidden></section>
    <small>回復の目安は通常HP40%、生存優先は70%。全力攻撃は回復なし。MP温存は攻撃にMPを使いません。</small>
    <label>自動進行で敗北したら <select name="training"><option value="0">停止</option><option value="1">前の面で1勝</option><option value="3">前の面で3勝</option><option value="5">前の面で5勝</option><option value="10">前の面で10勝</option></select></label>
    <small>同じ章のクリア済みの前ステージで育成して戻ります。再挑戦は各面3回まで。育成中に関門で負けたら、もう1面戻って鍛え、関門に再挑戦します。再度負けると停止します。</small>
    <label>連戦上限 <select name="limit"><option value="0">制限なし</option><option>5</option><option>10</option><option>30</option><option>100</option></select> 戦</label>
    <label><input type="checkbox" name="equip"> 装備入手時に全身を自動装備</label>
    <label><input type="checkbox" name="sell"> 新規ドロップの重複通常品を自動売却</label>
    <small>売却は取り消せません。ロック・お気に入り・追加効果付きは残します。装備と売却は本編の連戦時のみ。</small>
    <button class="btn-main" style="position:sticky;bottom:0;z-index:2" value="save">作戦を保存して閉じる</button></form>`;
  document.body.appendChild(panel);
  const fields = panel.querySelector('form').elements;
  for (const el of panel.querySelectorAll('select')) el.style.cssText='background:#252c36;color:#f2d398;padding:7px;border:1px solid #827354;font-size:16px';
  const editor = panel.querySelector('[data-tactics]');
  let current, draft;
  function showRules() {
    editor.hidden = fields.plan.value !== 'custom';
    if (!editor.hidden) editRules(editor,draft,state.currentJob.name);
  }
  fields.plan.onchange=showRules;
  const refresh = () => { config.textContent = `×${fields.pace.value} 設定`; };
  refresh();
  const report = document.createElement('div');
  report.id='resultAutoReport';
  report.style.cssText='white-space:pre-line;color:#e7cc96;font-size:13px;line-height:1.6;margin:6px 0';
  byId('resultTitle').after(report);
  const camp = document.createElement('button');
  camp.id='resultCamp';
  camp.className='btn-sub';
  camp.style.cssText='display:none;width:100%;margin-bottom:8px';
  byId('resultTitle').after(camp);
  let timer, continuing = false, tally = session(), startSeq, campId;
  let recovery=null;
  function stop() {
    recovery=null;
    clearTimeout(timer);
    select.value = 'off';
    cancel.style.display = 'none';
    continuing = false;
  }
  function endCamp() {
    const message = collectCamp();
    if (message) report.textContent += '\n' + message;
    camp.style.display='none';
  }
  camp.addEventListener('click', () => {
    stop();
    if (state.data.autoCamp) return endCamp();
    if (!beginCamp(campId)) return;
    camp.textContent='放置中 ・ タップで終了して受け取る';
  });
  config.addEventListener('click', () => {
    clearTimeout(timer);
    if (battle.engine.over) return;
    draft=current.rules.map(row=>[...row]);
    fields.plan.value=current.plan;
    panel.returnValue='';
    showRules();
    panel.showModal();
    panel.scrollTop=0;
  });
  panel.addEventListener('close', () => {
    if (panel.returnValue==='save') {
      remember(state,fields.plan.value,draft);
      current=profile(state);
    }
    fields.plan.value=current.plan;
    refresh();
    if (!battle.engine.over) schedule();
  });
  function active(el) {
    return !document.hidden && el.classList.contains('active') &&
      !document.querySelector('dialog[open], [aria-modal="true"]:not([hidden]):not(.hidden)');
  }
  function schedule() {
    clearTimeout(timer);
    if (select.value === 'off') return;
    const engine = battle.engine;
    timer = setTimeout(() => {
      if (engine !== battle.engine || !active(screen) || battle.techMenuKind || battle.locked) return stop();
      const command = chooseCommand(engine, battle.selectedTargetId, current.plan, current.rules);
      if (!command) return stop();
      battle._onCommand(command);
      if (!engine.over) schedule();
    }, 550 / Number(fields.pace.value));
  }
  select.addEventListener('change', () => {
    if (select.value === 'off' || battle.engine.over || battle.techMenuKind) stop();
    else schedule();
  });
  for (const event of ['pointerdown', 'click']) {
    screen.addEventListener(event, e => { if (!select.contains(e.target) && !config.contains(e.target)) stop(); }, true);
    results.addEventListener(event, e => {
      if (continuing) return;
      clearTimeout(timer);
      if (camp.contains(e.target) || event === 'pointerdown') return;
      stop();
      if (state.data.autoCamp) endCamp();
    }, true);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (state.data.autoCamp) endCamp(); });
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', e => { if (e.persisted && state.data.autoCamp) endCamp(); });
  return {
    start() {
      if (!continuing) { stop(); tally = session(); }
      current=profile(state);
      fields.plan.value=current.plan;
      startSeq = state.data.nextInstanceSeq;
      report.textContent='';
      camp.style.display='none';
      continuing = false;
      schedule();
    },
    finish(stage, result) {
      if (select.value === 'off') return;
      const next = select.value === 'forward' && ordinary(stage) ? nextStageAfter(stage) : null;
      const cleared = state.isStageCleared(stage.id);
      clearTimeout(timer);
      let id = destination(select.value, stage, result, next, battle.engine?.chapter, cleared);
      addResult(tally,result);
      const rounds=Number(fields.training?.value);
      recovery = select.value==='forward' && ordinary(stage) && battle.startTraining
        ? recoveryStep(recovery,stage,battle.engine.chapter,result,rounds,key=>state.isStageCleared(key))
        : null;
      if (recovery?.halt) {
        report.textContent=summary(tally)+'\n'+recovery.halt;
        return stop();
      }
      if (recovery?.action==='train' || recovery?.action==='repeat') id='resultRetryBtn';
      if (recovery?.action==='return' && next?.id!==recovery.goal) return stop();
      // Forward stops at the chapter boundary. Still equip earned gear, never
      // extend auto-selling to a result that has no continuation.
      const chapterEnd = !id && select.value==='forward' && fields.equip.checked &&
        stage.boss && ordinary(stage) && !stage.hunt && cleared && result.cleared &&
        !result.retreated && !result.world2?.event && /^ch\d+$/.test(battle.engine?.chapter?.id) &&
        battle.engine.chapter.stages.filter(s=>!s.branch).at(-1)?.id===stage.id;
      if ((id || chapterEnd) && active(results)) {
        try {
          handleGear(tally,result,startSeq,fields.equip.checked,!!id && fields.sell.checked);
        } catch (error) {
          stop();
          report.textContent=summary(tally)+'\n装備処理を中断しました。所持品を確認してください。';
          console.error('Auto equipment error',error);
          return;
        }
      }
      report.textContent=summary(tally);
      if (recovery) report.textContent+='\n'+(recovery.left
        ? '育成 '+recovery.farm.id+' あと'+recovery.left+'勝 → '+(recovery.via ? recovery.via.id+' → ' : '')+recovery.goal
        : recovery.goal+' 再挑戦 '+recovery.attempt+'/3');
      if (!recovery && id === 'resultRetryBtn' && /^\d+-\d+$/.test(stage.id)) {
        campId=stage.id;
        camp.textContent='放置開始 ｜ 1分ごとに基本EXP・Gの20%（最大8時間）';
        camp.style.display='block';
      }
      const limit = Number(fields.limit.value);
      if (!id || !active(results) || (limit && tally.runs>=limit)) return stop();
      const button = byId(id);
      if (!button || button.disabled || button.classList.contains('hidden')) return stop();
      const train = recovery?.action==='train' ? recovery.farm : null;
      const label = train ? train.name : id === 'resultRetryBtn' ? '再挑戦' : next.name;
      cancel.textContent = `3秒後に${label}へ ・ 停止`;
      cancel.style.display = 'block';
      results.scrollTop = 0;
      cancel.scrollIntoView({block:'nearest'});
      timer = setTimeout(() => {
        if (state.data.autoCamp || !active(results) || !button.isConnected || button.disabled || !button.getClientRects().length) return stop();
        cancel.style.display = 'none';
        continuing = true;
        try { if (train) battle.startTraining(train); else button.click(); } finally { if (continuing) stop(); }
      }, 3000);
    },
  };
}
