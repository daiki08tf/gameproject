/* ============================================================
   TextBattleScreen（テキスト戦闘：画面表示・コマンド入力）
   BattleEngine（戦闘ルール・計算）とBattleLog（文章化）を橋渡しする、
   DOM操作専任のレイヤー。旧BattleScreen（js/battle.js、リアルタイム
   Canvas戦闘）はそのまま未使用で残し、こちらは完全に独立した新しい
   画面として追加する（元指示19番）。
   ============================================================ */
import { BattleEngine } from '../battleEngine.js';
import { describeRound, describeBattleEnd } from '../battleLog.js';
import { installAutoPlay } from './autoPlay.js';
import { Audio_ } from '../audio.js';

const MAX_LOG_LINES = 200; // ログが際限なく伸びないよう上限を設ける

export class TextBattleScreen {
  constructor() {
    this.engine = null;
    this.onEnd = null;
    this.selectedTargetId = null;
    this.logLines = [];
    this.locked = false; // コマンド解決中の多重入力防止

    this.el = {
      stageName: document.getElementById('tbStageName'),
      remain: document.getElementById('tbEnemyRemainText'),
      hpFill: document.getElementById('tbHpFill'),
      hpText: document.getElementById('tbHpText'),
      mpFill: document.getElementById('tbMpFill'),
      mpText: document.getElementById('tbMpText'),
      buffText: document.getElementById('tbBuffText'),
      enemyList: document.getElementById('tbEnemyList'),
      log: document.getElementById('tbLog'),
      retreatBtn: document.getElementById('tbRetreatBtn'),
      commandGrid: document.getElementById('tbCommandGrid'),
      attackBtn: document.getElementById('tbAttackBtn'),
      spellBtn: document.getElementById('tbSpellBtn'),
      skillBtn: document.getElementById('tbSkillBtn'),
      guardBtn: document.getElementById('tbGuardBtn'),
      itemBtn: document.getElementById('tbItemBtn'),
      fleeBtn: document.getElementById('tbFleeBtn'),
      techMenu: document.getElementById('tbTechMenu'),
      techMenuTitle: document.getElementById('tbTechMenuTitle'),
      techList: document.getElementById('tbTechList'),
      techBackBtn: document.getElementById('tbTechBackBtn'),
    };

    this.el.retreatBtn.setAttribute('aria-label', '戦闘を即時離脱');
    this._installLogReader();
    this.el.attackBtn.addEventListener('click', () => this._onCommand({ type: 'attack', targetId: this.selectedTargetId }));
    this.el.guardBtn.addEventListener('click', () => this._onCommand({ type: 'guard' }));
    // とくぎ・じゅもんは単一技ではなく習得済み技一覧のサブメニューを開く
    // （元指示：「とくぎ」ボタンを押したら習得済みskills一覧を表示する）
    this.el.skillBtn.addEventListener('click', () => this._openTechMenu('skill'));
    this.el.spellBtn.addEventListener('click', () => this._openTechMenu('spell'));
    this.el.itemBtn.addEventListener('click', () => this._openTechMenu('item'));
    this.el.techBackBtn.addEventListener('click', () => this._closeTechMenu());
    this.el.fleeBtn.addEventListener('click', () => this._onCommand({ type: 'flee' }));

    // 画面上部の✕は「にげる」コマンド（成功率あり・Boss戦不可）とは別物で、
    // 旧battle.jsのretreatBtnと同じ無条件・即時の離脱（元指示19番：既存の
    // 挙動を壊さない）
    this.el.retreatBtn.addEventListener('click', () => this._onForceRetreat());
  }

  start(stageId, onEnd, blessingId, launchOpts) {
    if (this.engine?.stage.isRift && !this.engine.over && this.engine.stage.id === stageId) return;
    try {
      this.engine = new BattleEngine(stageId, blessingId, launchOpts);
    } catch (error) {
      if (error.code === 'REGIONAL_CHALLENGE_LOCKED') {
        queueMicrotask(() => onEnd?.({cleared:false,retreated:true,regionalChallengeLocked:true,expGained:0,goldGained:0,items:[]}));
        return;
      }
      if (error.code !== 'RIFT_KEY_UNAVAILABLE') throw error;
      queueMicrotask(() => onEnd?.({ cleared: false, retreated: true, keyMissing: true, rewards: { gold: 0, exp: 0 } }));
      return;
    }
    if (typeof Option !== 'undefined') this.autoPlay ??= installAutoPlay(this);
    this.onEnd = result => {
      onEnd?.(result);
      this.autoPlay?.finish(this.engine.stage, result);
    };
    this.selectedTargetId = null;
    this.logLines = [];
    this.locked = false;
    this.techMenuKind = null; // 'skill' | 'spell' | null（開いていない）

    this.el.stageName.textContent = this.engine.stage.name + (this.engine.stage.hunt ? '【巡回】' : '');
    this._pushLines(['戦闘開始！']);
    // 表示専用に最初の遭遇グループだけ先に見せる（ラウンドはまだ消費しない。
    // このグループの「出現直後の猶予」はBattleEngine側の_freshGroupPending
    // フラグとして保持され、続く最初のコマンド解決時にも正しく効く）
    this._revealNextGroupIfNeeded();
    this._render();
    this.autoPlay?.start();
  }

  // 現在の遭遇グループを全滅させた直後は、engine.aliveEnemies.length===0の
  // まま次のコマンド入力待ちになってしまう（「こうげき」ボタンはenemies不在
  // だと無効化されるため、advanceTurn内蔵の自動出現に辿り着く手段が無くなる）。
  // ここでグループ全滅の直後に次のグループを表示専用で呼び出しておくことで、
  // コマンドボタンが再び有効になり、プレイヤーが次に何をすべきか迷わない
  // （元指示10番：wave構成は維持しつつ、テンポよく次の集団へ進む）。
  _revealNextGroupIfNeeded() {
    if (!this.engine || this.engine.over) return;
    if (this.engine.aliveEnemies.length > 0) return;
    const startEvent = this.engine.beginNextEncounter();
    if (startEvent) this._pushLines(describeRound([startEvent]));
  }

  _onCommand(command) {
    if (!this.engine || this.engine.over || this.locked) return;
    if (command.type === 'attack' && this.engine.aliveEnemies.length === 0) return;
    Audio_.tap();
    this.locked = true;
    this.techMenuKind = null; // 技を選んだら（あるいは選ばずに他コマンドを押したら）サブメニューは閉じる
    const { events, over, result } = this.engine.advanceTurn(command);
    this._pushLines(describeRound(events));
    if (over) {
      this._pushLines(describeBattleEnd(result));
      this._render();
      // ログの結果を一瞬見せてからリザルト画面へ渡す（元指示21番：テンポは
      // 保ちつつ、最後の1行が読めないまま画面転換しないようにする）
      setTimeout(() => { if (this.onEnd) this.onEnd(result); }, 550);
      return;
    }
    this._revealNextGroupIfNeeded();
    this.locked = false;
    this._render();
  }

  // とくぎ・じゅもん・どうぐの一覧サブメニューを開閉する（コマンドグリッドと排他表示）
  _openTechMenu(kind) {
    if (!this.engine || this.engine.over || this.locked) return;
    const list = kind === 'spell' ? this.engine.availableSpells()
      : kind === 'item' ? this.engine.availableConsumables()
      : this.engine.availableSkills();
    if (list.length === 0) return; // 念のため（習得済み0件ならボタン自体disabledのはず）
    Audio_.tap();
    this.techMenuKind = kind;
    this._render();
  }
  _closeTechMenu() {
    Audio_.tap();
    this.techMenuKind = null;
    this._render();
  }

  _onForceRetreat() {
    if (!this.engine || this.engine.over) return;
    Audio_.tap();
    const result = this.engine.forceRetreat();
    this._pushLines(describeBattleEnd(result));
    this._render();
    if (this.onEnd) this.onEnd(result);
  }

  _pushLines(lines) {
    for (const line of lines) this.logLines.push(line);
    if (this.logLines.length > MAX_LOG_LINES) this.logLines.splice(0, this.logLines.length - MAX_LOG_LINES);
  }

  _render() {
    const { engine } = this;
    const p = engine.player;
    this.el.hpFill.style.width = `${Math.max(0, p.hp / p.maxHp * 100)}%`;
    const critical = p.maxHp > 0 && p.hp > 0 && p.hp <= p.maxHp * 0.25;
    this.el.hpFill.classList.toggle('tb-critical', critical);
    this.el.hpText.textContent = `${critical ? '危険 ' : ''}HP ${Math.max(0, Math.round(p.hp))}/${p.maxHp}`;
    this.el.mpFill.style.width = `${p.maxMp > 0 ? Math.max(0, p.mp / p.maxMp * 100) : 0}%`;
    this.el.mpText.textContent = `${Math.max(0, Math.round(p.mp))}/${p.maxMp}`;
    this._renderPlayerBuffs();

    const remaining = Math.max(0, engine.totalToDefeat - engine.defeated);
    this.el.remain.textContent = `残り ${remaining}`;

    this._renderEnemies();
    this._renderLog();
    this._renderCommands();
    this._renderTechMenu();
  }

  _renderEnemies() {
    const { engine } = this;
    const list = this.el.enemyList;
    list.innerHTML = '';
    const alive = engine.aliveEnemies;
    // 選択中のターゲットが死亡/不在なら、生存先頭を初期選択にしておく
    if (!alive.some((e) => e.id === this.selectedTargetId)) {
      this.selectedTargetId = alive[0] ? alive[0].id : null;
    }
    for (const e of engine.enemies) {
      const card = document.createElement('div');
      card.className = 'tb-enemy-card'
        + (e.dead ? ' dead' : '')
        + (e.boss ? ' boss' : '')
        + (!e.dead && e.id === this.selectedTargetId ? ' selected' : '')
        + (e.pendingSpecial ? ' telegraph' : '');
      const tag = e.dead ? '（撃破）' : e.pendingSpecial ? '（技の予兆…！）' : e.elite ? '（エリート）' : e.boss ? '（BOSS）' : '';
      // Combat 3の敵は次の手番の行動をcombat3WillUseSkill/combat3Skillに
      // 予約済み（combat3EnemyAI.js planCombat3Skill）。それを敵カードに
      // 「狙い：技名」として表示し、誰を優先して倒すかの判断材料にする。
      const intent = !e.dead && e.combat3WillUseSkill && e.combat3Skill
        ? `<div class="tb-enemy-intent">狙い：${e.combat3Skill.name}</div>` : '';
      // Session 7 — Boss位相の可読性。現在の位相と次の変化までの
      // 距離を示し、「読み」を報いる（具体値を全開示せず余白を残す）。
      const enc = e.combat3Encounter;
      let phaseLine = '';
      if (!e.dead && enc?.profile?.phases?.length) {
        const next = enc.profile.phases[enc.nextPhase];
        const remain = next ? Math.max(0, Math.ceil((e.hp / Math.max(1, e.maxHp) - next.ratio) * 100)) : null;
        phaseLine = `<div class="tb-enemy-intent">位相 ${enc.nextPhase + 1}/${enc.profile.phases.length + 1}${next ? ` ・ 形態変化まで${remain > 15 ? '余裕あり' : remain > 0 ? 'あと少し' : '目前'}` : ' ・ 最終位相'}</div>`;
      }
      card.innerHTML = `
        <div class="tb-enemy-name-row"><span>${e.name}</span><span class="tag">${tag}</span></div>
        <div class="bar hp-bar small"><div class="fill" style="width:${e.dead ? 0 : Math.max(0, e.hp / e.maxHp * 100)}%"></div></div>
        ${intent}
        ${phaseLine}
      `;
      if (!e.dead) card.addEventListener('click', () => { this.selectedTargetId = e.id; this._renderEnemies(); });
      list.appendChild(card);
    }
  }

  _installLogReader() {
    const row = this.el.mpText.parentElement;
    if (!row || row.querySelector('.tb-read-log')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tb-read-log';
    button.textContent = '履歴';
    button.setAttribute('aria-haspopup', 'dialog');
    const reader = document.createElement('dialog');
    reader.className = 'tb-history';
    reader.setAttribute('aria-label', '戦闘履歴');
    reader.innerHTML = '<header><strong>戦闘履歴</strong><button type="button">閉じる</button></header><small>開いた時点の記録です。自動戦闘は続きます。</small><div tabindex="0"></div>';
    const lines = reader.querySelector('div');
    reader.querySelector('button').addEventListener('click', () => reader.close());
    button.addEventListener('click', () => {
      lines.innerHTML = this.el.log.innerHTML;
      reader.showModal();
      lines.scrollTop = lines.scrollHeight;
    });
    row.append(button, reader);
    this.historyReader = reader;
  }

  _renderLog() {
    if (this.engine?.over && this.historyReader?.open) this.historyReader.close();
    const log = this.el.log;
    log.innerHTML = this.logLines.map((line) => `<p>${line}</p>`).join('');
    log.scrollTop = log.scrollHeight;
  }

  _renderCommands() {
    const { engine } = this;
    // コマンドグリッドとサブメニューは排他表示（元指示：「とくぎ」ボタンを
    // 押したら習得済みskills一覧を表示する）
    this.el.commandGrid.classList.toggle('hidden', !!this.techMenuKind);
    this.el.techMenu.classList.toggle('hidden', !this.techMenuKind);
    if (this.techMenuKind) return; // サブメニュー表示中はグリッド側のdisabled更新は不要

    const skills = engine.availableSkills();
    const spells = engine.availableSpells();
    this.el.skillBtn.disabled = engine.over || skills.length === 0;
    this.el.spellBtn.disabled = engine.over || spells.length === 0;

    this.el.fleeBtn.disabled = engine.over || !engine.canFlee();
    this.el.attackBtn.disabled = engine.over || engine.aliveEnemies.length === 0;
    this.el.guardBtn.disabled = engine.over;
    this.el.itemBtn.disabled = engine.over || engine.availableConsumables().length === 0;
  }

  // プレイヤーのバフ/デバフをHUDに表示する。敵スキルの弱体（atk/spd↓）や
  // どうぐ・とくぎの強化が見えないと「効いているのか分からない」ため、
  // HP/MP行の下に「ATK↑2 / SPD↓1」のような短い状態行を出す。
  _renderPlayerBuffs() {
    const el = this.el.buffText;
    if (!el) return;
    const buffs = this.engine.player.buffs || {};
    const LABEL = { atk: 'ATK', def: 'DEF', spd: 'SPD', mag: 'MAG', critAdd: '会心', evasionAdd: '回避', regenAdd: '再生' };
    const parts = [];
    for (const stat in buffs) {
      const b = buffs[stat];
      if (!b || b.turnsLeft <= 0) continue;
      const isDown = (b.mult != null && b.mult < 1) || (b.value != null && b.value < 0);
      const isUp = (b.mult != null && b.mult > 1) || (b.value != null && b.value > 0);
      if (!isDown && !isUp) continue;
      parts.push(`${LABEL[stat] || stat}${isDown ? '↓' : '↑'}${b.turnsLeft}`);
    }
    el.textContent = parts.join('　');
    el.classList.toggle('hidden', parts.length === 0);
  }

  // とくぎ・じゅもんの技一覧サブメニューの中身を描画する（元指示の表示例：
  // 「渾身の一撃　MP6」のように名前とMPコストを並べる。未習得技は表示しない）
  _renderTechMenu() {
    if (!this.techMenuKind) return;
    const { engine } = this;
    const kind = this.techMenuKind;
    this.el.techMenuTitle.textContent = kind === 'spell' ? 'じゅもん' : kind === 'item' ? 'どうぐ' : 'とくぎ';
    if (kind === 'item') { this._renderItemMenu(); return; }
    const list = kind === 'spell' ? engine.availableSpells() : engine.availableSkills();
    this.el.techList.innerHTML = '';
    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'tb-tech-empty';
      empty.textContent = kind === 'spell' ? 'まだ習得したじゅもんがない' : 'まだ習得したとくぎがない';
      this.el.techList.appendChild(empty);
      return;
    }
    for (const tech of list) {
      const probe = engine._probeTechnique(kind, tech.id);
      const item = document.createElement('div');
      item.className = 'tb-tech-item';
      const costLabel = tech.goldCostPct != null || tech.goldCostFlat != null
        ? `MP${tech.mpCost}${tech.mpCost ? '・' : ''}Gold`
        : `MP${tech.mpCost}`;
      item.innerHTML = `<span>${tech.name}</span><span class="tb-tech-cost">${costLabel}</span>`;
      if (!probe.ok) item.setAttribute('disabled', 'true');
      item.addEventListener('click', () => {
        if (!probe.ok) return; // クールダウン中等は選択そのものを弾く（無駄なコマンド送信を避ける）
        this._onCommand({ type: kind, techId: tech.id, targetId: this.selectedTargetId });
      });
      this.el.techList.appendChild(item);
    }
  }

  // どうぐサブメニュー：所持している消耗品を「名前×個数＋効果」で並べる。
  // 使うと1ラウンドを消費する（敵はそのラウンド行動する）のはとくぎと同じ。
  _renderItemMenu() {
    const { engine } = this;
    const list = engine.availableConsumables();
    this.el.techList.innerHTML = '';
    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'tb-tech-empty';
      empty.textContent = 'どうぐを持っていない（鍛冶屋の「道具」タブで買える）';
      this.el.techList.appendChild(empty);
      return;
    }
    for (const entry of list) {
      const item = document.createElement('div');
      item.className = 'tb-tech-item';
      item.innerHTML = `<span>${entry.item.name} ×${entry.count}<span class="tb-tech-sub">${entry.item.desc}</span></span><span class="tb-tech-cost">使う</span>`;
      item.addEventListener('click', () => {
        this._onCommand({ type: 'item', itemId: entry.id });
      });
      this.el.techList.appendChild(item);
    }
  }
}
