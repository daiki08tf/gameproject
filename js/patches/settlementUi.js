import {renderRegionalRumorBoard} from '../screens/regionalRumorBoard.js';
import {renderRegionalSagaBoard} from '../screens/regionalSagaBoard.js';
import { state } from '../state.js';
import { mountSettlementVillage } from './settlementVillageUi.js';
import {renderRegionalDevelopmentBoard} from '../screens/regionalDevelopmentBoard.js';
import { SETTLEMENT_AREA_GROUPS,SETTLEMENT_MATERIALS,settlementCost,settlementEraForLevel,settlementResidentRole } from '../data/settlement.js';
import { pixelIconHtml } from '../ui/pixelIcons.js';
import { bindOverlayDialog } from './overlayA11y.js';
import { openHearingDialog, openResidentDialog } from './rumorHearing.js';
import { materialShortfallHint } from './pacingMaterials.js';
function showScreen(id){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));document.getElementById(id)?.classList.add('active');}
const BUILDING_ICON={hall:'settlement',inn:'heal',market:'market',watch:'adventure',ranch:'ranch'};
const ERA_TONE={frontier:'linear-gradient(135deg,rgba(83,66,44,.92),rgba(30,35,31,.96))',village:'linear-gradient(135deg,rgba(65,91,58,.92),rgba(31,48,40,.96))',town:'linear-gradient(135deg,rgba(71,84,111,.92),rgba(35,42,61,.96))',city:'linear-gradient(135deg,rgba(91,71,94,.92),rgba(43,36,54,.97))',capital:'linear-gradient(135deg,rgba(112,88,38,.94),rgba(47,39,28,.98))'};
function materialLine(){return Object.values(SETTLEMENT_MATERIALS).map(m=>`<span class="pixel-resource">${pixelIconHtml(m.id,'sm')}<span>${m.name} ${state.data.settlementMaterials?.[m.id]||0}</span></span>`).join('　');}
function costText(cost){return Object.entries(cost||{}).filter(([,v])=>v>0).map(([k,v])=>`<span class="pixel-resource">${pixelIconHtml(k,'sm')}<span>${v}</span></span>`).join(' ');}
function rewardText(reward={}){const parts=[];if(reward.gold)parts.push(`Gold ${reward.gold}`);for(const [k,v] of Object.entries(reward.materials||{})){const m=SETTLEMENT_MATERIALS[k];if(v>0)parts.push(`${m?.name||k} ${v}`);}return parts.join(' / ');}
function tradeCard(building){
  const t=state.lifeSkills().find(x=>x.building===building);
  if(!t)return '';
  return `<div class="forge-card-sub">生活技能　${t.name} Lv.${t.rank} ／ ${t.rank?t.label+' +'+t.bonus+'%':'建築で解放'}
    <br>施設Lv.1・5・10・15・20で成長。拠点全体で1つ選択。
    <button class="inline-btn" data-trade="${t.id}" aria-pressed="${t.active}" ${t.rank?'':'disabled'}>${t.active?'選択中・解除':'選択'}</button></div>`;
}
function buildingCard(b){const lv=state.settlementLevel(b.id),next=Math.min(b.maxLevel,lv+1),check=state.canUpgradeSettlement(b.id),cost=lv<b.maxLevel?settlementCost(b.id,next):null;let status='';if(check.ok)status='強化可能';else if(check.reason==='hall')status=`集会所Lv.${next}が必要`;else if(check.reason==='materials')status='素材不足';else if(check.reason==='max')status='MAX';const milestone=[5,10,15,20].includes(next),matHint=check.reason==='materials'?materialShortfallHint(cost):'';return `<div class="forge-card"><div class="forge-card-top"><div class="forge-card-name">${pixelIconHtml(BUILDING_ICON[b.id]||'settlement')} ${b.name}</div><strong>Lv.${lv}/${b.maxLevel}</strong></div><div class="forge-card-sub">${b.desc}</div>${tradeCard(b.id)}<div class="forge-card-sub" style="margin-top:6px;">${lv>=b.maxLevel?'最大強化':`次Lv費用: ${costText(cost)} ／ ${status}${milestone?' ／ ★発展節目':''}`}</div>${matHint?`<div class="forge-card-sub" style="margin-top:4px;opacity:.85;">主な入手先 — ${matHint}</div>`:''}<button class="forge-card-btn settlement-upgrade" data-building="${b.id}" ${check.ok?'':'disabled'}>${lv>=b.maxLevel?'MAX':milestone?'節目まで発展させる':'建築・強化する'}</button></div>`;}
function residentRequirement(r){const parts=[];if(r.minHall)parts.push(`集会所Lv.${r.minHall}`);if(r.minBuilding)parts.push(`${state.settlementBuildings.find(b=>b.id===r.minBuilding.id)?.name||r.minBuilding.id}Lv.${r.minBuilding.level}`);if(r.minStageClears)parts.push(`冒険クリア${r.minStageClears}`);if(r.minCodexSeen)parts.push(`Codex遭遇${r.minCodexSeen}`);if(r.minCodexKills)parts.push(`討伐${r.minCodexKills}`);if(r.minRecruitedCodex)parts.push(`仲間化${r.minRecruitedCodex}`);return parts.join(' / ')||'初期';}
function residentRoster(){state.refreshSettlementResidents?.();const residents=state.settlementResidents?.()||[],summary=state.settlementResidentSummary?.()||{joined:0,total:residents.length},joined=residents.filter(r=>r.joined),waiting=residents.filter(r=>!r.joined);const joinedHtml=joined.map(r=>{const role=settlementResidentRole(r.role),building=state.settlementBuildings.find(b=>b.id===r.buildingId);return `<div class="forge-card" data-settlement-resident="${r.id}" style="padding:10px 12px;"><div class="forge-card-top"><div class="forge-card-name">${r.name}</div><strong>${role?.name||r.role}</strong></div><div class="forge-card-sub">配属：${building?.name||r.buildingId} ／ 加入：${r.source}</div><div class="forge-card-sub" style="margin-top:5px;">${r.event}</div><button class="forge-card-btn resident-talk" data-resident="${r.id}" style="margin-top:8px;">話を聞く</button></div>`;}).join('');const waitingHtml=waiting.length?`<details class="forge-card" style="margin-top:8px;"><summary>未加入の住民 ${waiting.length}名</summary><div style="margin-top:8px;display:grid;gap:6px;">${waiting.map(r=>{const role=settlementResidentRole(r.role);return `<div class="forge-card-sub">??? / ${role?.name||r.role} — 条件：${residentRequirement(r)}</div>`;}).join('')}</div></details>`:'';return `<section class="settlement-residents" data-settlement-residents style="margin-top:14px;"><div class="forge-card" style="padding:10px 12px;margin-bottom:8px;"><div class="forge-card-top"><div class="forge-card-name">住民名簿</div><strong>${summary.joined}/${summary.total}</strong></div><div class="forge-card-sub">住民は人口値ではなく、役割・加入経緯・配属施設を持つ。住民が永久に失われることはない。</div></div><div style="display:grid;gap:8px;">${joinedHtml||'<div class="forge-card"><div class="forge-card-sub">集会所Lv.5以降、街の発展や冒険実績に応じて住民が集まり始める。</div></div>'}</div>${waitingHtml}</section>`;}
function escapeRumor(value){return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');}
function tavernPanel(){if(!state.settlementTavernUnlocked?.())return `<section class="settlement-tavern" data-settlement-tavern style="margin-top:14px;"><div class="forge-card"><div class="forge-card-top"><div class="forge-card-name">酒場</div><strong>LOCKED</strong></div><div class="forge-card-sub">開拓村（集会所Lv.5）になると、噂と依頼が集まる酒場が開く。</div></div></section>`;const rumors=state.settlementTavernRumors?.()||[],requests=state.settlementTavernRequests?.()||[],unheard=state.unheardRumorCount?.()||0;const rumorHtml=rumors.map(r=>`<div class="forge-card" data-tavern-rumor="${escapeRumor(r.id)}" style="padding:10px 12px;"><div class="forge-card-top"><div class="forge-card-name">${escapeRumor(r.title)}</div><strong>${escapeRumor(r.source||'噂')}</strong></div><div class="forge-card-sub">${escapeRumor(r.text)}</div></div>`).join('');const requestHtml=requests.map(r=>{const status=r.claimed?'達成済み':r.complete?'報告可能':`${r.current}/${r.goal.value}`;return `<div class="forge-card" data-tavern-request="${r.id}" style="padding:10px 12px;"><div class="forge-card-top"><div class="forge-card-name">${r.type==='long'?'【長期】':''}${r.title}</div><strong>${status}</strong></div><div class="forge-card-sub">${r.desc}</div><div class="forge-card-sub" style="margin-top:6px;">目標：${r.goal.label} ／ 報酬：${rewardText(r.reward)}</div><button class="forge-card-btn tavern-claim" data-request="${r.id}" ${r.complete&&!r.claimed?'':'disabled'} style="margin-top:8px;">${r.claimed?'報告済み':r.complete?'依頼を報告する':'進行中'}</button></div>`;}).join('');return `<section class="settlement-tavern" data-settlement-tavern style="margin-top:14px;"><div class="forge-card" style="padding:10px 12px;margin-bottom:8px;"><div class="forge-card-top"><div class="forge-card-name">酒場・噂と依頼</div><strong>開拓村+</strong></div><div class="forge-card-sub">既存の冒険・Codex・賞金首・Abyssなどから情報を集める街の情報ハブ。Story必須情報をランダム抽選には置かない。</div><button class="forge-card-btn tavern-hear-all" style="margin-top:10px;width:100%;">${unheard?`噂を聞き集める（未聞 ${unheard}件）`:'噂を聞き集める'}</button></div><details class="forge-card" open><summary>今聞ける噂 ${rumors.length}件</summary><div style="margin-top:8px;display:grid;gap:8px;">${rumorHtml}</div></details><details class="forge-card" open style="margin-top:8px;"><summary>ローカル依頼 ${requests.length}件</summary><div style="margin-top:8px;display:grid;gap:8px;">${requestHtml}</div></details></section>`;}
function showResidentEvent(resident){if(!resident)return;document.getElementById('settlementResidentOverlay')?.remove();const role=settlementResidentRole(resident.role),building=state.settlementBuildings.find(b=>b.id===resident.buildingId);const overlay=document.createElement('div');overlay.id='settlementResidentOverlay';Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'9997',background:'rgba(0,0,0,.76)',display:'flex',alignItems:'center',justifyContent:'center',padding:'24px'});overlay.innerHTML=`<div class="forge-card" style="max-width:500px;width:100%;text-align:center;"><div style="font-size:12px;letter-spacing:.18em;opacity:.72;">NEW RESIDENT</div><h2 style="margin:8px 0 4px;">${resident.name}</h2><strong>${role?.name||resident.role} ／ ${building?.name||resident.buildingId}</strong><div class="forge-card-sub" style="margin-top:12px;line-height:1.7;">${resident.event}</div><button class="forge-card-btn" id="settlementResidentClose" style="margin-top:16px;">迎え入れる</button></div>`;document.body.appendChild(overlay);const closeResident=()=>{restoreResidentFocus();overlay.remove();showPendingResidentEvent();};const restoreResidentFocus=bindOverlayDialog(overlay,overlay.querySelector('.forge-card'),closeResident);document.getElementById('settlementResidentClose')?.addEventListener('click',closeResident);}
function showPendingResidentEvent(){const resident=state.consumeSettlementResidentEvent?.();if(resident)showResidentEvent(resident);}
function showEvolution(era){if(!era)return;document.getElementById('settlementEvolutionOverlay')?.remove();const overlay=document.createElement('div');overlay.id='settlementEvolutionOverlay';Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'9998',background:'rgba(0,0,0,.78)',display:'flex',alignItems:'center',justifyContent:'center',padding:'24px'});overlay.innerHTML=`<div class="forge-card ${era.visualClass}" style="max-width:520px;width:100%;text-align:center;background:${ERA_TONE[era.id]||ERA_TONE.frontier};border:1px solid rgba(255,255,255,.22);box-shadow:0 18px 60px rgba(0,0,0,.55);"><div style="font-size:12px;letter-spacing:.18em;opacity:.72;">SETTLEMENT EVOLUTION</div><h2 style="margin:8px 0 4px;">${era.name}へ発展！</h2><strong>${era.tagline}</strong><div class="forge-card-sub" style="margin-top:12px;line-height:1.7;">${era.atmosphere}</div><button class="forge-card-btn" id="settlementEvolutionClose" style="margin-top:16px;">街を見て回る</button></div>`;document.body.appendChild(overlay);const closeEvolution=()=>{restoreEvolutionFocus();overlay.remove();showPendingResidentEvent();};const restoreEvolutionFocus=bindOverlayDialog(overlay,overlay.querySelector('.forge-card'),closeEvolution);document.getElementById('settlementEvolutionClose')?.addEventListener('click',closeEvolution);}
function showPendingEvolution(){const era=state.consumeSettlementEvolution?.();if(era)showEvolution(era);else showPendingResidentEvent();}
export function renderSettlement(){const content=document.getElementById('settlementContent');if(!content)return;state.refreshSettlementResidents?.();const hall=state.settlementLevel('hall'),era=settlementEraForLevel(hall),nextEra=era.milestone===null?null:settlementEraForLevel(era.milestone);const evolution=nextEra?`次の発展：集会所 Lv.${era.milestone} → ${nextEra.name}`:'最終発展段階に到達';const top=`<div class="forge-card settlement-hero ${era.visualClass}" data-settlement-era="${era.id}" style="background:${ERA_TONE[era.id]||ERA_TONE.frontier};border:1px solid rgba(255,255,255,.18);"><div class="forge-card-top"><div class="forge-card-name">${era.name}</div><strong>集会所 Lv.${hall}</strong></div><div style="font-weight:700;margin-top:6px;">${era.tagline}</div><div class="forge-card-sub" style="margin-top:6px;line-height:1.65;">${era.atmosphere}</div><div class="forge-card-sub" style="margin-top:8px;"><strong>${evolution}</strong></div><div class="forge-card-sub" style="margin-top:10px;">${materialLine()}</div></div>`;const areas=SETTLEMENT_AREA_GROUPS.map(area=>{const buildings=area.buildingIds.map(id=>state.settlementBuildings.find(b=>b.id===id)).filter(Boolean);return `<section class="settlement-area" data-settlement-area="${area.id}" style="margin-top:14px;"><div class="forge-card" style="padding:10px 12px;margin-bottom:8px;"><div class="forge-card-top"><div class="forge-card-name">${area.name}</div><span>${buildings.length}施設</span></div><div class="forge-card-sub">${area.desc}</div></div>${buildings.map(buildingCard).join('')}</section>`;}).join('');content.innerHTML=top+projectPanel()+tavernPanel()+residentRoster()+areas;mountSettlementVillage(content,state,hall);bindProjectPanel(content);content.querySelectorAll('[data-trade]').forEach(btn=>btn.addEventListener('click',()=>{
    const id=btn.dataset.trade;
    if(state.chooseLifeSkill(state.lifeSkills().some(t=>t.id===id&&t.active)?null:id))renderSettlement();
  }));content.querySelectorAll('.settlement-upgrade').forEach(btn=>btn.addEventListener('click',()=>{const r=state.upgradeSettlement(btn.dataset.building);if(!r.ok)return;renderSettlement();if(r.evolution){const pending=state.consumeSettlementEvolution?.()||r.evolution;showEvolution(pending);}else showPendingResidentEvent();}));content.querySelectorAll('.tavern-claim').forEach(btn=>btn.addEventListener('click',()=>{const r=state.claimSettlementTavernRequest?.(btn.dataset.request);if(r?.ok)renderSettlement();}));content.querySelector('.tavern-hear-all')?.addEventListener('click',()=>openHearingDialog());content.querySelectorAll('.resident-talk').forEach(btn=>btn.addEventListener('click',()=>{const resident=(state.settlementResidents?.()||[]).find(r=>r.id===btn.dataset.resident);if(resident)openResidentDialog(resident);}));renderRegionalDevelopmentBoard(content,null,{onChange:renderSettlement});renderRegionalRumorBoard(content,null);renderRegionalSagaBoard(content,null);}
function install(){const menu=document.querySelector('.home-menu');if(menu&&!document.getElementById('goSettlementBtn')){const btn=document.createElement('button');btn.id='goSettlementBtn';btn.className='menu-card';btn.innerHTML='<span class="menu-icon" aria-hidden="true"></span><span>開拓拠点</span>';menu.appendChild(btn);btn.addEventListener('click',()=>{renderSettlement();showScreen('settlementScreen');showPendingEvolution();});}if(!document.getElementById('settlementScreen')){const section=document.createElement('section');section.id='settlementScreen';section.className='screen';section.innerHTML='<header class="subbar"><button class="btn-back" id="settlementBackBtn">←</button><h2>開拓拠点</h2></header><div id="settlementContent" class="blacksmith-content"></div>';document.body.insertBefore(section,document.querySelector('.toast'));document.getElementById('settlementBackBtn').addEventListener('click',()=>showScreen('homeScreen'));}}
install();

function projectPanel(){
  if(!state.pinnedConstruction)return '';
  const goal=state.pinnedConstruction();
  const title=goal?goal.name+' Lv.'+goal.target+(goal.next?'　残り'+goal.steps+'工事':'　達成'):'施設を選んで必要素材を確認';
  return `<section data-settlement-tab-group="base" class="forge-card" style="margin-top:10px">
    <div class="forge-card-name">建設計画</div>
    <div class="forge-card-sub" id="projectTitle">${title}</div>
    <details id="projectPicker"><summary style="padding:12px 0;cursor:pointer">${goal?'目標を変更':'建設費を試算'}</summary>
      <div style="display:flex;gap:6px">
        <select aria-label="建設施設" id="projectBuilding" style="flex:1;min-width:0;min-height:44px"></select>
        <select aria-label="目標レベル" id="projectLevel" style="min-height:44px"></select>
      </div>
      <div id="projectEstimate" class="forge-card-sub"></div>
      <button id="projectPin" class="forge-card-btn">目標に設定</button>
      ${goal?'<button id="projectClear" class="forge-card-btn">目標を解除</button>':''}
    </details>
    <div id="projectStatus"></div>
  </section>`;
}

export function bindProjectPanel(root){
  const get=id=>root.querySelector('#'+id);
  const buildings=get('projectBuilding'),levels=get('projectLevel');
  if(!buildings||!levels)return;
  const options=state.constructionOptions().filter(b=>b.level<b.max);
  const goal=state.pinnedConstruction(),have=state.data.settlementMaterials;
  const title=k=>SETTLEMENT_MATERIALS[k].name;
  const text=b=>Object.entries(b).filter(([,n])=>n).map(([k,n])=>title(k)+' '+n.toLocaleString()).join(' ／ ')||'なし';
  function add(el,value,label){
    const item=document.createElement('option');item.value=value;item.textContent=label;el.appendChild(item);
  }
  for(const b of options)add(buildings,b.id,b.name+' Lv.'+b.level);
  if(goal?.next)buildings.value=goal.id;
  function estimate(){
    const plan=state.constructionPlan(buildings.value,Number(levels.value));
    get('projectEstimate').textContent=plan?'前提施設込み '+plan.steps+'工事　'+text(plan.cost)+'。不足　'+text(plan.missing):'すべての施設が上限に達しました。';
    get('projectPin').disabled=!plan;
  }
  function fill(){
    levels.replaceChildren();
    const b=options.find(x=>x.id===buildings.value);
    if(b){
      for(let n=b.level+1;n<=b.max;n++)add(levels,String(n),'Lv.'+n+' まで');
      if(goal?.next&&b.id===goal.id)levels.value=String(goal.target);
    }
    estimate();
  }
  fill();
  buildings.addEventListener('change',fill);levels.addEventListener('change',estimate);
  get('projectPin').addEventListener('click',()=>{
    if(state.pinConstruction(buildings.value,Number(levels.value)))renderSettlement();
  });
  get('projectClear')?.addEventListener('click',()=>{state.pinConstruction(null);renderSettlement();});
  if(!goal)return;
  const status=get('projectStatus');
  const cards=Object.keys(goal.cost).map(k=>{
    const need=goal.cost[k],delta=goal.delta[k];
    return `<div style="padding:8px;border:1px solid #ffffff24;border-radius:8px">
      <strong>${title(k)}</strong>　${have[k].toLocaleString()}
      <div class="forge-card-sub">必要 ${need.toLocaleString()}　${goal.missing[k]?'不足 '+goal.missing[k].toLocaleString():'充足'}</div>
      <div class="forge-card-sub">設定時比 ${delta>0?'+':''}${delta.toLocaleString()}</div>
    </div>`;
  }).join('');
  const next=goal.next;
  status.innerHTML=`<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${cards}</div>
    <div class="forge-card-sub">設定時比は建設・取引・消費も含む所持数の変化です。</div>`;
  if(!next)return;
  const hint=materialShortfallHint(goal.cost);
  status.insertAdjacentHTML('beforeend',`
    <p class="forge-card-sub">次の工事　${next.name} Lv.${next.level}<br>${text(next.cost)}</p>
    <button id="projectBuild" class="forge-card-btn" ${goal.ready?'':'disabled'}>${goal.ready?'この1段階を建設':'次の工事の素材が不足'}</button>
    <div class="forge-card-sub">${hint}</div>`);
  get('projectBuild').addEventListener('click',()=>{
    const current=state.pinnedConstruction();
    if(!current?.ready||current.id!==goal.id||current.target!==goal.target||
       current.next.id!==next.id||current.next.level!==next.level){renderSettlement();return;}
    const result=next.facility?state.upgradeRanchFacility(next.id):state.upgradeSettlement(next.id);
    renderSettlement();
    if(result.evolution)showEvolution(state.consumeSettlementEvolution?.()||result.evolution);
    else if(result.ok)showPendingResidentEvent();
  });
  const trades=state.projectTrades();
  const market=state.settlementLevel('market');
  const help=document.createElement('p');help.className='forge-card-sub';
  help.textContent=market<1?'市場Lv.1で余剰素材を交換できます。':
    '建設に必要な分を残して不足分だけ交換できます。他の用途での消費は制限されません。'+
    (market<5?' 境界石は市場Lv.5で解放。':'')+(!trades.length?' 現在の交換候補はありません。':'');
  status.appendChild(help);
  if(!trades.length)return;
  status.insertAdjacentHTML('beforeend',`<select id="projectOffer" aria-label="資材交換" style="width:100%;min-height:44px"></select>
    <div style="display:flex;gap:8px;margin-top:6px"><input id="projectQty" type="number" min="1" step="1" inputmode="numeric" aria-label="受取数" style="width:45%;font-size:16px">
    <button id="projectMax" class="forge-card-btn">最大数</button></div>
    <p class="forge-card-sub" id="projectAfter" aria-live="polite"></p>
    <button class="forge-card-btn" id="projectExchange">交換する</button>`);
  const offer=get('projectOffer'),qty=get('projectQty'),exchange=get('projectExchange');
  trades.forEach((t,i)=>add(offer,String(i),title(t.from)+' '+t.rate+' → '+title(t.to)+' 1　最大 '+t.max+'個'));
  const selected=()=>trades[Number(offer.value)];
  function preview(){
    const t=selected(),n=Number(qty.value);
    exchange.disabled=!Number.isSafeInteger(n)||n<1||n>t.max;
    get('projectAfter').textContent=exchange.disabled?'受取数を1〜'+t.max+'で入力してください。':
      '交換後　'+title(t.from)+' '+(have[t.from]-n*t.rate)+' ／ '+title(t.to)+' '+(have[t.to]+n);
    exchange.textContent=exchange.disabled?'交換する':title(t.from)+' '+n*t.rate+' を '+title(t.to)+' '+n+' に交換';
  }
  function reset(){qty.max=String(selected().max);qty.value='1';preview();}
  offer.addEventListener('change',reset);qty.addEventListener('input',preview);
  get('projectMax').addEventListener('click',()=>{qty.value=qty.max;preview();});
  exchange.addEventListener('click',()=>{
    state.exchangeForProject(selected(),Number(qty.value));
    renderSettlement();
  });
  reset();
}
