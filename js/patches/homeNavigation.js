/* ============================================================
   Home navigation organizer — UI Foundation 3.0
   Keeps existing button IDs/listeners while replacing the growing vertical
   menu with one primary Adventure CTA plus compact category drawers.
   ============================================================ */
import './adventureWorld4Session.js';
import './adventureWorld4Ui.js';
import './adventureWorld4EventChainRuntime.js';
import './adventureWorld4MysterySceneRuntime.js';
import './adventureWorld4HiddenRouteUi.js';
import './stageFirstNavigationUi.js';
import './coreLoopClr16MobileUi.js';
import './coreLoopClr17LootIdentityUi.js';
import './settlementCore.js';
import './settlementTavern.js';
import './settlementProduction.js';
import './settlementMarket.js';
import './settlementResearch.js';
import './settlementExploration.js';
import './settlementSecrets.js';
import './settlementDefense.js';
import './settlementSeasons.js';
import './settlementIdentity.js';
import './settlementExpeditions.js';
import './regionalExpeditionRuntime.js';
import './regionalIndustryRuntime.js';
import './regionalDevelopmentRuntime.js';
import './settlementEndgameNetwork.js';
import './settlementArena.js';
import './settlementChronicle.js';
import './settlementCapital.js';
import './settlementFortuneTelling.js';
import './fishing.js';
import './archaeology.js';
import './treasureHunt.js';
import './settlementIncidents.js';
import './regionCodex.js';
import './ch1RumorThreads.js';
import './settlementUi.js';
import './settlementProductionUi.js';
import './settlementMarketUi.js';
import './settlementResearchUi.js';
import './adventureWorld4InvestigationUi.js';
import './settlementExplorationUi.js';
import './settlementSecretsUi.js';
import './settlementDefenseUi.js';
import './settlementSeasonsUi.js';
import './settlementIdentityUi.js';
import './settlementExpeditionsUi.js';
import './settlementEndgameNetworkUi.js';
import './settlementArenaUi.js';
import './settlementChronicleUi.js';
import './settlementCapitalUi.js';
import './settlementUi4.js';
import './settlementFortuneTellingUi.js';
import './fishingUi.js';
import './fishingCodexUi.js';
import './archaeologyUi.js';
import './archaeologyCodexUi.js';
import './treasureHuntUi.js';
import './regionCodexUi.js';
import './settlementIncidentsUi.js';
import './ch1RumorThreadsCampfireUi.js';
import './monsterRanchCore.js';
import './monsterRanch2Facilities.js';
import './monsterRanch2Complete.js';
import './monsterRanch2Economy.js';
import './settlementRanch3.js';
import './ranchSpeciesGrade.js';
import './monsterRanchUi.js';
import './monsterRanch2FacilitiesUi.js';
import './monsterRanch2CompleteUi.js';
import './settlementRanch3Ui.js';
import './settlementCompactUi.js';
import './companionBondUi.js';
import './uiFoundationBootstrap.js';
import './equipmentCompactUi.js';
import './monsterRanchCompactUi.js';
import './ranchCollectionUi.js';
import './endgameGuidanceUi.js';
import './buildLoadoutsUi.js';
import './systemDeepeningPackA.js';
import './systemDeepeningPackB.js';
import './systemDeepeningPackC.js';
import './contentPackIIAB.js';
import './contentPackIICD.js';
import './contentPackIIE.js';
import './contentPackIIIA.js';
import './contentPackIIIB.js';
import './contentPackIVA.js';
import './monsterCodexCompactUi.js';
import { enhanceHome } from './finalIntegrationUi.js';
import { applyHomePixelIcons, pixelIconHtml } from '../ui/pixelIcons.js';

const HOME_HUBS = [
  {
    id: 'character',
    title: 'キャラクター',
    subtitle: '能力・職業・仲間・覚醒',
    buttons: ['goStatusBtn', 'goJobBtn', 'goCompanionBtn', 'goRebirthBtn'],
  },
  {
    id: 'equipment',
    title: '装備',
    subtitle: '所持品・比較・鍛冶',
    buttons: ['goEquipBtn', 'goBlacksmithBtn'],
  },
  {
    id: 'records',
    title: '記録',
    subtitle: '図鑑・深淵・拠点・復元',
    buttons: ['goMonsterCodexBtn', 'goAbyssBtn', 'goSettlementBtn', 'goSpellBtn'],
  },
];

function ensureHomeStyles() {
  if (document.querySelector('link[data-ui-foundation-home]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'css/home3.css';
  link.dataset.uiFoundationHome = 'true';
  document.head.appendChild(link);
}

function makeHubToggle(hub, hasMembers) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'home-hub-toggle';
  button.dataset.homeHubToggle = hub.id;
  button.disabled = !hasMembers;
  button.setAttribute('aria-expanded', 'false');
  button.innerHTML = `
    <span class="home-hub-title">${hub.title}</span>
    <span class="home-hub-subtitle">${hub.subtitle}</span>
    <span class="home-hub-chevron" aria-hidden="true">›</span>
  `;
  return button;
}

function closeAllHubs(menu, exceptId = null) {
  menu.querySelectorAll('[data-home-hub-panel]').forEach((panel) => {
    const open = panel.dataset.homeHubPanel === exceptId;
    panel.classList.toggle('open', open);
    panel.hidden = !open;
  });
  menu.querySelectorAll('[data-home-hub-toggle]').forEach((toggle) => {
    const open = toggle.dataset.homeHubToggle === exceptId;
    toggle.classList.toggle('active', open);
    toggle.setAttribute('aria-expanded', String(open));
  });
}

function organizeHomeMenu() {
  ensureHomeStyles();
  const menu = document.querySelector('#homeScreen .home-menu');
  if (!menu || menu.dataset.uiFoundation3 === 'true') { enhanceHome(); return; }

  const allCards = [...menu.querySelectorAll('.menu-card')];
  const buttons = new Map(allCards.map((btn) => [btn.id, btn]));
  const adventure = buttons.get('goStageBtn');
  if (!adventure) return;

  menu.replaceChildren();
  menu.classList.add('home-menu-v3');

  const primary = document.createElement('div');
  primary.className = 'home-primary-action';
  adventure.classList.add('home-adventure-primary');
  const adventureLabel = adventure.querySelector('span:last-child');
  if (adventureLabel) adventureLabel.textContent = '冒険する';
  primary.appendChild(adventure);
  menu.appendChild(primary);

  const shortcuts = document.createElement('nav');
  shortcuts.className = 'home-shortcuts';
  shortcuts.setAttribute('aria-label', '冒険の準備');
  for (const [id, icon, label] of [
    ['goEquipBtn', 'armor', '装備'],
    ['goBlacksmithBtn', 'blacksmith', '鍛冶'],
    ['goCompanionBtn', 'companion', '仲間'],
    ['goSettlementBtn', 'settlement', '拠点'],
  ]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = pixelIconHtml(icon) + '<span>' + label + '</span>';
    button.addEventListener('click', () => document.getElementById(id)?.click());
    shortcuts.appendChild(button);
  }
  menu.appendChild(shortcuts);

  const hubGrid = document.createElement('div');
  hubGrid.className = 'home-hub-grid';
  const panels = document.createElement('div');
  panels.className = 'home-hub-panels';

  for (const hub of HOME_HUBS) {
    const members = hub.buttons.map((id) => buttons.get(id)).filter(Boolean);
    const toggle = makeHubToggle(hub, members.length > 0);
    hubGrid.appendChild(toggle);

    const panel = document.createElement('section');
    panel.className = 'home-hub-panel';
    panel.dataset.homeHubPanel = hub.id;
    panel.hidden = true;

    const heading = document.createElement('div');
    heading.className = 'home-hub-panel-heading';
    heading.textContent = hub.title;
    panel.appendChild(heading);

    const grid = document.createElement('div');
    grid.className = 'home-hub-actions';
    members.forEach((button) => {
      button.classList.add('home-secondary-action');
      grid.appendChild(button);
    });
    panel.appendChild(grid);
    panels.appendChild(panel);

    toggle.addEventListener('click', () => {
      const alreadyOpen = toggle.getAttribute('aria-expanded') === 'true';
      closeAllHubs(menu, alreadyOpen ? null : hub.id);
      if (!alreadyOpen) panel.scrollIntoView({ block: 'nearest' });
    });
  }

  menu.append(hubGrid, panels);
  menu.dataset.uiFoundation3 = 'true';
  applyHomePixelIcons();
  enhanceHome();
}

organizeHomeMenu();

const homeScreen = document.getElementById('homeScreen');
if (homeScreen && homeScreen.dataset.uix2Refresh !== 'true') {
  homeScreen.dataset.uix2Refresh = 'true';
  new MutationObserver((mutations) => {
    if (homeScreen.classList.contains('active') && mutations.some((mutation) => mutation.attributeName === 'class')) enhanceHome();
  }).observe(homeScreen, { attributes: true, attributeFilter: ['class'] });
}
export { organizeHomeMenu, HOME_HUBS };
