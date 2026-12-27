/* Village map presentation on the existing settlement screen.
   No observer, save field, currency, new facility, or unlock rule.
   Existing buttons and section cards remain the sole mutation/entry paths. */
import {SETTLEMENT_BUILDINGS, SETTLEMENT_ERAS, settlementEraForLevel} from '../data/settlement.js';
import {drawSettlementVillage, VILLAGE_WIDTH, VILLAGE_HEIGHT} from '../ui/settlementVillageArt.js';

// Integer world-pixel anchors; the same land and plots are used at every era.
export const VILLAGE_PLOTS = Object.freeze([
  {id:'hall',x:51,y:48,core:true},
  {id:'watch',x:140,y:47,core:true},
  {id:'inn',x:136,y:89,core:true},
  {id:'tavern',x:48,y:99,label:'酒場',gate:'settlementTavernUnlocked',tab:'life',selector:'[data-settlement-tavern]'},
  {id:'production',x:49,y:155,label:'生産区',gate:'settlementProductionUnlocked',button:'settlementProductionBtn'},
  {id:'market',x:143,y:148,core:true},
  {id:'ranch',x:51,y:211,core:true},
  {id:'research',x:135,y:199,label:'研究所',gate:'settlementResearchUnlocked',button:'settlementResearchBtn'},
  {id:'smith',x:48,y:255,label:'鍛冶屋',button:'goBlacksmithBtn'},
  {id:'expedition',x:136,y:247,label:'遠征隊',tab:'expedition',selector:'[data-settlement-expeditions]'},
].map(Object.freeze));
const NAMES = new Map(SETTLEMENT_BUILDINGS.map(b=>[b.id,b.name]));

// Visual tier only. Reuse canonical milestones, not an independent level/era.
const rankFor = level=>level<1?0:Math.max(1,SETTLEMENT_ERAS.indexOf(settlementEraForLevel(level))+1);
export function settlementVillageModel(state, hallLevel) {
  const levels=Object.fromEntries(SETTLEMENT_BUILDINGS.map(b=>[b.id,Number(state.settlementLevel(b.id))||0]));
  const hall=hallLevel??levels.hall,era=settlementEraForLevel(hall),eraIndex=SETTLEMENT_ERAS.indexOf(era);
  return {
    era,eraIndex,hall,levels,
    residents:state.settlementResidentSummary?.()?.joined||0,
    monsters:state.ranchCount?.()||0,
    plots:VILLAGE_PLOTS.map(plot=>{
      const level=plot.core?levels[plot.id]:null;
      const built=plot.core?level>0:plot.gate?!!state[plot.gate]?.():true;
      return {...plot,label:NAMES.get(plot.id)||plot.label,level,built,rank:plot.core?rankFor(level):Math.max(1,eraIndex+1)};
    }),
  };
}

let mapExpanded=true;
function makeElement(doc,tag,cls,text){
  const el=doc.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;
}
function openExistingSection(root,tab,selector,status){
  root.querySelector('[data-settlement-tab="'+tab+'"]')?.click();
  const target=root.querySelector(selector);
  const card=target?.classList.contains('settlement-upgrade')?target.closest('.forge-card'):target;
  if(!card){status.textContent='施設一覧から開いてください。';return false;}
  if(card.tagName==='DETAILS')card.open=true;
  else if(card.firstElementChild?.tagName==='DETAILS')card.firstElementChild.open=true;
  card.tabIndex=-1;
  card.focus({preventScroll:true});
  card.scrollIntoView({block:'start',behavior:'auto'});
  return true;
}
export function mountSettlementVillage(root,state,hallLevel){
  if(root.querySelector('[data-settlement-village]'))return;
  const doc=root.ownerDocument,model=settlementVillageModel(state,hallLevel);
  const panel=makeElement(doc,'details','settlement-village');
  panel.setAttribute('data-settlement-village','');
  panel.dataset.settlementTabGroup='base';
  panel.open=mapExpanded;
  panel.addEventListener('toggle',()=>{if(panel.isConnected)mapExpanded=panel.open;});
  const heading=makeElement(doc,'summary','settlement-village-title');
  heading.append(makeElement(doc,'strong','',model.era.name+'の地図'),makeElement(doc,'span','','集会所 Lv.'+model.hall));
  panel.append(heading);
  const scene=makeElement(doc,'div','settlement-village-scene');
  const canvas=makeElement(doc,'canvas','settlement-village-canvas');
  canvas.width=VILLAGE_WIDTH;canvas.height=VILLAGE_HEIGHT;canvas.setAttribute('aria-hidden','true');
  scene.append(canvas);
  const status=makeElement(doc,'div','settlement-village-status');
  status.setAttribute('role','status');
  const navigate=plot=>{
    if(plot.core){
      openExistingSection(root,'base','.settlement-upgrade[data-building="'+plot.id+'"]',status);
    }else if(plot.button){
      const button=doc.getElementById(plot.button);
      if(button)button.click();else status.textContent='施設一覧から開いてください。';
    }else openExistingSection(root,plot.tab,plot.selector,status);
  };
  for(const plot of model.plots){
    const b=makeElement(doc,'button','settlement-village-plot');
    b.type='button';b.dataset.villagePlot=plot.id;
    b.dataset.visualRank=String(plot.rank);
    b.dataset.built=String(plot.built);
    b.style.left=(100*plot.x/VILLAGE_WIDTH)+'%';b.style.top=(100*plot.y/VILLAGE_HEIGHT)+'%';
    const label=plot.label+(plot.core?(plot.level>0?' Lv.'+plot.level:' 建設地'):'');
    b.setAttribute('aria-label',label+'を開く');
    b.append(makeElement(doc,'span','settlement-village-plot-name',plot.label));
    if(plot.core)b.append(makeElement(doc,'span','settlement-village-plot-level',plot.level>0?'Lv.'+plot.level:'建設地'));
    else if(!plot.built)b.append(makeElement(doc,'span','settlement-village-plot-level','準備中'));
    b.addEventListener('click',()=>navigate(plot));
    scene.append(b);
  }
  panel.append(scene);
  const shortcuts=makeElement(doc,'div','settlement-village-shortcuts');
  const jump=(label,tab,selector)=>{
    const b=makeElement(doc,'button','',label);b.type='button';
    b.addEventListener('click',()=>openExistingSection(root,tab,selector,status));shortcuts.append(b);
  };
  jump('施設一覧','base','[data-settlement-area]');
  jump('牧場管理','base','[data-settlement-ranch3]');
  jump('地域開拓','base','[data-regional-development]');
  jump('防衛局','defense','[data-settlement-defense]');
  panel.append(shortcuts,status);
  // renderSettlement already owns this root. Inserting synchronously there
  // avoids an extra MutationObserver and preserves every existing panel.
  root.insertBefore(panel,root.firstChild);
  try{const context=canvas.getContext('2d');if(!context)throw new Error('Canvas unavailable');drawSettlementVillage(context,model);}catch{
    // Canvas unavailable: keep all actual button/section entry points usable.
    scene.classList.add('settlement-village-no-canvas');
  }
}
